/**
 * Structured error classification for Grok API responses
 */

import type { GrokErrorCode } from './types';

// ---------------------------------------------------------------------------
// Custom error class
// ---------------------------------------------------------------------------

export class GrokApiError extends Error {
  constructor(
    message: string,
    public readonly code: GrokErrorCode,
    public readonly statusCode?: number,
    public readonly isTransient: boolean = false,
  ) {
    super(message);
    this.name = 'GrokApiError';
  }
}

// ---------------------------------------------------------------------------
// Classify HTTP status codes into error codes
// ---------------------------------------------------------------------------

export function classifyHttpError(status: number, body?: string): GrokApiError {
  switch (true) {
    case status === 401:
      return new GrokApiError(
        'Unauthorized – check XAI_API_KEY',
        'unauthorized',
        status,
        false,
      );

    case status === 400:
      return new GrokApiError(
        `Bad request: ${body ?? 'unknown'}`,
        'bad_request',
        status,
        false,
      );

    case status === 429:
      return new GrokApiError(
        'Rate limited by Grok API',
        'rate_limited',
        status,
        true, // transient – safe to retry after backoff
      );

    case status >= 500 && status < 600:
      return new GrokApiError(
        `Grok server error (${status})`,
        'server_error',
        status,
        true,
      );

    default:
      return new GrokApiError(
        `Unexpected HTTP ${status}: ${body ?? 'unknown'}`,
        'unknown',
        status,
        false,
      );
  }
}

// ---------------------------------------------------------------------------
// Classify network / runtime errors
// ---------------------------------------------------------------------------

export function classifyNetworkError(err: unknown): GrokApiError {
  if (err instanceof GrokApiError) return err;

  const message = err instanceof Error ? err.message : String(err);

  // Timeout detection (AbortController or node timeout)
  if (
    message.includes('abort') ||
    message.includes('timeout') ||
    message.includes('Timeout')
  ) {
    return new GrokApiError(message, 'timeout', undefined, true);
  }

  // DNS / connection failures
  if (
    message.includes('ECONNREFUSED') ||
    message.includes('ENOTFOUND') ||
    message.includes('fetch failed') ||
    message.includes('network')
  ) {
    return new GrokApiError(message, 'network_error', undefined, true);
  }

  return new GrokApiError(message, 'unknown', undefined, false);
}
