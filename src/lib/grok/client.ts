/**
 * Centralized Grok API client with production resilience patterns.
 *
 * Request flow:
 *   1. Rate limiter  (token bucket – per-user + global)
 *   2. Circuit breaker (in-memory state machine)
 *   3. HTTP request with retry + exponential backoff
 *   4. Response validation
 *   5. Token/cost tracking
 *
 * All Grok calls in the app should go through this client.
 */

import { z } from 'zod';
import type {
  GrokRequestOptions,
  GrokApiResponse,
  GrokResult,
  GrokError,
  GrokResponse,
  GrokModel,
} from './types';
import { DEFAULT_MODEL, MAX_TOKENS } from './types';
import { classifyHttpError, classifyNetworkError, GrokApiError } from './errors';
import { checkCircuit, recordSuccess, recordFailure } from './circuit-breaker';
import { checkGrokRateLimit } from './rate-limiter';
import { withRetry, DEFAULT_RETRY_CONFIG } from './retry';
import { estimateCost } from './token-utils';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const GROK_API_BASE = 'https://api.x.ai/v1';
const REQUEST_TIMEOUT_MS = 30_000; // 30 seconds

function getApiKey(): string {
  const key = process.env.XAI_API_KEY;
  if (!key) {
    throw new GrokApiError(
      'XAI_API_KEY environment variable is not set',
      'unauthorized',
    );
  }
  return key;
}

// ---------------------------------------------------------------------------
// Core: raw API call (single attempt, no retry)
// ---------------------------------------------------------------------------

async function callGrokApi(options: GrokRequestOptions): Promise<GrokApiResponse> {
  const apiKey = getApiKey();
  const model = options.model ?? DEFAULT_MODEL;
  const maxTokens = options.max_tokens ?? MAX_TOKENS[options.step ?? 'default'] ?? MAX_TOKENS.default;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${GROK_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: options.messages,
        max_tokens: maxTokens,
        temperature: options.temperature ?? 0.3,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw classifyHttpError(response.status, body);
    }

    const data = (await response.json()) as GrokApiResponse;
    return data;
  } catch (err) {
    if (err instanceof GrokApiError) throw err;
    throw classifyNetworkError(err);
  } finally {
    clearTimeout(timeout);
  }
}

// ---------------------------------------------------------------------------
// Public: high-level chat completion (with all resilience layers)
// ---------------------------------------------------------------------------

/**
 * Send a chat completion request through the full resilience pipeline.
 *
 * Pipeline: rate limit → circuit breaker → retry(fetch) → validate → track
 */
export async function grokChat(options: GrokRequestOptions): Promise<GrokResult> {
  const startTime = Date.now();
  const model = options.model ?? DEFAULT_MODEL;
  const userId = options.userId ?? 'anonymous';

  // 1. Rate limiting
  const rateResult = checkGrokRateLimit(userId);
  if (!rateResult.allowed) {
    return {
      success: false,
      error: `Rate limited. Retry after ${rateResult.retryAfterSeconds}s`,
      code: 'rate_limited',
      isDegraded: false,
      fallbackUsed: false,
    } as unknown as GrokResult; // caller should check success
  }

  // 2. Circuit breaker
  try {
    checkCircuit();
  } catch (err) {
    if (err instanceof GrokApiError && err.code === 'circuit_open') {
      return {
        success: false,
        error: err.message,
        code: 'circuit_open',
        isDegraded: true,
        fallbackUsed: false,
      } as unknown as GrokResult;
    }
    throw err;
  }

  // 3. Retry with exponential backoff
  try {
    const apiResponse = await withRetry(
      () => callGrokApi(options),
      DEFAULT_RETRY_CONFIG,
    );

    // Record success in circuit breaker
    recordSuccess();

    // Extract content
    const content = apiResponse.choices?.[0]?.message?.content ?? '';
    const usage = apiResponse.usage ?? { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
    const costUsd = estimateCost(model, usage);
    const latencyMs = Date.now() - startTime;

    return {
      success: true,
      data: content,
      raw: content,
      model: apiResponse.model ?? model,
      usage,
      latencyMs,
      costEstUsd: costUsd,
    };
  } catch (err) {
    // Record failure in circuit breaker
    recordFailure();

    const apiError =
      err instanceof GrokApiError
        ? err
        : classifyNetworkError(err);

    return {
      success: false,
      error: apiError.message,
      code: apiError.code,
      isDegraded: true,
      fallbackUsed: false,
    } as unknown as GrokResult;
  }
}

// ---------------------------------------------------------------------------
// Public: structured chat completion with Zod validation + repair
// ---------------------------------------------------------------------------

/**
 * Send a chat completion and parse the response against a Zod schema.
 *
 * If the initial parse fails, attempts a single "repair" by asking Grok
 * to fix the JSON. If repair fails, returns a typed error.
 */
export async function grokChatStructured<T>(
  options: GrokRequestOptions,
  schema: z.ZodType<T>,
): Promise<GrokResponse<T>> {
  const result = await grokChat(options);

  // If the raw call failed, propagate
  if (!result.success) {
    return result as unknown as GrokError;
  }

  // Attempt to parse JSON from the response
  let parsed: unknown;
  try {
    // Strip markdown code fences if present
    let cleaned = result.data.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }
    parsed = JSON.parse(cleaned);
  } catch (err) {
    // Response is not valid JSON – log and attempt repair
    console.error('[grok-client] JSON parse failed for step:', options.step);
    console.error('[grok-client] Raw response (first 500 chars):', result.data.slice(0, 500));
    return attemptRepair(options, result, schema);
  }

  // Validate against Zod schema
  const validation = schema.safeParse(parsed);
  if (validation.success) {
    return {
      ...result,
      data: validation.data,
    };
  }

  // Schema validation failed – log and attempt repair
  console.error('[grok-client] Schema validation failed for step:', options.step);
  console.error('[grok-client] Validation errors:', JSON.stringify(validation.error.issues));
  console.error('[grok-client] Parsed data:', JSON.stringify(parsed).slice(0, 500));
  return attemptRepair(options, result, schema);
}

// ---------------------------------------------------------------------------
// Repair logic: single attempt to fix malformed JSON
// ---------------------------------------------------------------------------

async function attemptRepair<T>(
  originalOptions: GrokRequestOptions,
  failedResult: GrokResult,
  schema: z.ZodType<T>,
): Promise<GrokResponse<T>> {
  console.log('[grok-client] Initial parse failed, attempting single repair…');

  const repairOptions: GrokRequestOptions = {
    ...originalOptions,
    step: 'repair',
    messages: [
      {
        role: 'system',
        content:
          'You are a JSON repair assistant. Fix the following JSON so it is valid and matches the expected structure. Return ONLY valid JSON, no explanation.',
      },
      {
        role: 'user',
        content: `The following JSON response was malformed or missing required fields. Fix it:\n\n${failedResult.raw}`,
      },
    ],
    max_tokens: MAX_TOKENS.repair,
  };

  const repairResult = await grokChat(repairOptions);

  if (!repairResult.success) {
    return {
      success: false,
      error: 'Repair attempt failed: ' + (repairResult as unknown as GrokError).error,
      code: 'validation_failed',
      isDegraded: true,
      fallbackUsed: false,
    };
  }

  // Try parsing the repaired response
  let repaired: unknown;
  try {
    // Strip markdown code fences if present
    let cleaned = repairResult.data.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }
    repaired = JSON.parse(cleaned);
  } catch {
    console.error('[grok-client] Repair produced invalid JSON:', repairResult.data.slice(0, 300));
    return {
      success: false,
      error: 'Repair produced invalid JSON',
      code: 'validation_failed',
      isDegraded: true,
      fallbackUsed: false,
    };
  }

  const validation = schema.safeParse(repaired);
  if (validation.success) {
    console.log('[grok-client] Repair succeeded');
    return {
      ...failedResult,
      data: validation.data,
      // Combine usage from both calls
      usage: {
        prompt_tokens:
          failedResult.usage.prompt_tokens + repairResult.usage.prompt_tokens,
        completion_tokens:
          failedResult.usage.completion_tokens + repairResult.usage.completion_tokens,
        total_tokens:
          failedResult.usage.total_tokens + repairResult.usage.total_tokens,
      },
      latencyMs: failedResult.latencyMs + repairResult.latencyMs,
      costEstUsd: failedResult.costEstUsd + repairResult.costEstUsd,
    };
  }

  console.log('[grok-client] Repair failed validation:', validation.error.message);
  return {
    success: false,
    error: `Validation failed after repair: ${validation.error.message}`,
    code: 'validation_failed',
    isDegraded: true,
    fallbackUsed: false,
  };
}

// ---------------------------------------------------------------------------
// Re-exports for convenience
// ---------------------------------------------------------------------------

export { getCircuitState, resetCircuit } from './circuit-breaker';
export { resetGrokRateLimiter, getUserBucketInfo } from './rate-limiter';
export type { GrokResult, GrokError, GrokResponse, GrokRequestOptions } from './types';
