/**
 * Types and constants for Grok API integration
 */

// ---------------------------------------------------------------------------
// Model configuration
// ---------------------------------------------------------------------------

export const GROK_MODELS = ['grok-3-mini', 'grok-3'] as const;
export type GrokModel = (typeof GROK_MODELS)[number];

export const DEFAULT_MODEL: GrokModel = 'grok-3-mini';

// Max tokens per chain step (cost controls)
// Note: score needs extra headroom for 5-item breakdown array with reasoning
export const MAX_TOKENS: Record<string, number> = {
  qualify: 800,
  score: 800,
  outreach: 800,
  repair: 500,
  default: 600,
};

// ---------------------------------------------------------------------------
// API request / response shapes (OpenAI-compatible)
// ---------------------------------------------------------------------------

export interface GrokMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GrokRequestOptions {
  model?: GrokModel;
  messages: GrokMessage[];
  max_tokens?: number;
  temperature?: number;
  /** Tag used for rate limiting / logging (e.g. "qualify", "score") */
  step?: string;
  /** Caller-supplied user ID for per-user rate limiting */
  userId?: string;
}

export interface GrokUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface GrokChoice {
  index: number;
  message: {
    role: string;
    content: string;
  };
  finish_reason: string;
}

export interface GrokApiResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: GrokChoice[];
  usage: GrokUsage;
}

// ---------------------------------------------------------------------------
// Client response wrapper
// ---------------------------------------------------------------------------

export interface GrokResult<T = string> {
  success: true;
  data: T;
  raw: string;
  model: string;
  usage: GrokUsage;
  latencyMs: number;
  costEstUsd: number;
}

export interface GrokError {
  success: false;
  error: string;
  code: GrokErrorCode;
  isDegraded: boolean;
  fallbackUsed: boolean;
}

export type GrokResponse<T = string> = GrokResult<T> | GrokError;

// ---------------------------------------------------------------------------
// Error classification
// ---------------------------------------------------------------------------

export type GrokErrorCode =
  | 'rate_limited'        // 429
  | 'unauthorized'        // 401
  | 'bad_request'         // 400
  | 'server_error'        // 500/502/503
  | 'timeout'             // request timeout
  | 'network_error'       // DNS / connection error
  | 'circuit_open'        // circuit breaker is open
  | 'validation_failed'   // Zod parse failure after repair
  | 'unknown';

/** Transient errors that are safe to retry */
export const TRANSIENT_ERRORS: GrokErrorCode[] = [
  'rate_limited',
  'server_error',
  'timeout',
  'network_error',
];

// ---------------------------------------------------------------------------
// Circuit breaker
// ---------------------------------------------------------------------------

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerConfig {
  /** Number of consecutive failures before opening the circuit */
  failureThreshold: number;
  /** Cooldown period in ms before transitioning to half-open */
  cooldownMs: number;
}

export const DEFAULT_CIRCUIT_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,
  cooldownMs: 60_000, // 60 seconds
};

// ---------------------------------------------------------------------------
// Rate limiter
// ---------------------------------------------------------------------------

export interface TokenBucketConfig {
  /** Max tokens (requests) in the bucket */
  maxTokens: number;
  /** Tokens added per second (refill rate) */
  refillRate: number;
}

export const PER_USER_RATE_LIMIT: TokenBucketConfig = {
  maxTokens: 10,    // 10 requests burst
  refillRate: 10 / 60, // ~0.167 tokens/sec = 10/min
};

export const GLOBAL_RATE_LIMIT: TokenBucketConfig = {
  maxTokens: 100,   // 100 requests burst
  refillRate: 100 / 60, // ~1.67 tokens/sec = 100/min
};
