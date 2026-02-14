/**
 * Retry utility with exponential backoff for Grok API calls.
 *
 * Only retries transient errors (429, 5xx, timeout, network).
 * Permanent errors (400, 401) fail immediately.
 *
 * Backoff schedule: 1s → 2s → 4s  (base * 2^attempt)
 */

import { GrokApiError } from './errors';
import { TRANSIENT_ERRORS, type GrokErrorCode } from './types';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export interface RetryConfig {
  /** Maximum number of retry attempts (does not count the initial attempt) */
  maxRetries: number;
  /** Base delay in ms (doubles each retry) */
  baseDelayMs: number;
  /** Maximum delay cap in ms */
  maxDelayMs: number;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelayMs: 1000,
  maxDelayMs: 8000,
};

// ---------------------------------------------------------------------------
// Retry wrapper
// ---------------------------------------------------------------------------

/**
 * Execute an async function with retry on transient errors.
 *
 * @param fn         The async operation to execute
 * @param config     Retry configuration
 * @param onRetry    Optional callback invoked before each retry (for logging)
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG,
  onRetry?: (attempt: number, error: GrokApiError, delayMs: number) => void,
): Promise<T> {
  let lastError: GrokApiError | undefined;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const apiError =
        err instanceof GrokApiError
          ? err
          : new GrokApiError(
              err instanceof Error ? err.message : String(err),
              'unknown',
            );

      lastError = apiError;

      // Don't retry permanent errors or if we've exhausted attempts
      if (!isTransient(apiError.code) || attempt === config.maxRetries) {
        throw apiError;
      }

      // Calculate delay with exponential backoff + small jitter
      const delay = Math.min(
        config.baseDelayMs * Math.pow(2, attempt) + Math.random() * 200,
        config.maxDelayMs,
      );

      onRetry?.(attempt + 1, apiError, delay);

      console.log(
        `[grok-retry] Attempt ${attempt + 1}/${config.maxRetries} failed (${apiError.code}). ` +
          `Retrying in ${Math.round(delay)}ms…`,
      );

      await sleep(delay);
    }
  }

  // Should not reach here, but satisfies TypeScript
  throw lastError ?? new GrokApiError('Max retries exceeded', 'unknown');
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isTransient(code: GrokErrorCode): boolean {
  return TRANSIENT_ERRORS.includes(code);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
