/**
 * Token-bucket rate limiter for Grok API calls.
 *
 * Maintains two buckets:
 *   1. Per-user  – 10 requests/min (burst: 10)
 *   2. Global    – 100 requests/min (burst: 100)
 *
 * Both must have tokens available for a request to proceed.
 * Returns Retry-After seconds when rate limited.
 */

import type { TokenBucketConfig } from './types';
import { PER_USER_RATE_LIMIT, GLOBAL_RATE_LIMIT } from './types';

// ---------------------------------------------------------------------------
// Bucket state
// ---------------------------------------------------------------------------

interface Bucket {
  tokens: number;
  lastRefill: number;
  config: TokenBucketConfig;
}

const userBuckets = new Map<string, Bucket>();
let globalBucket: Bucket | null = null;

// ---------------------------------------------------------------------------
// Rate limit result
// ---------------------------------------------------------------------------

export interface GrokRateLimitResult {
  allowed: boolean;
  /** Seconds until the caller can retry (only meaningful when allowed = false) */
  retryAfterSeconds: number;
  /** Remaining tokens for the user bucket */
  userRemaining: number;
  /** Remaining tokens for the global bucket */
  globalRemaining: number;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Check and consume a token from both the user and global buckets.
 * Returns whether the request is allowed.
 */
export function checkGrokRateLimit(userId: string): GrokRateLimitResult {
  const now = Date.now();

  // Initialize / refill global bucket
  if (!globalBucket) {
    globalBucket = createBucket(GLOBAL_RATE_LIMIT, now);
  }
  refill(globalBucket, now);

  // Initialize / refill user bucket
  let userBucket = userBuckets.get(userId);
  if (!userBucket) {
    userBucket = createBucket(PER_USER_RATE_LIMIT, now);
    userBuckets.set(userId, userBucket);
  }
  refill(userBucket, now);

  // Check global first (stricter from the caller's perspective)
  if (globalBucket.tokens < 1) {
    return {
      allowed: false,
      retryAfterSeconds: secondsUntilToken(globalBucket),
      userRemaining: Math.floor(userBucket.tokens),
      globalRemaining: 0,
    };
  }

  if (userBucket.tokens < 1) {
    return {
      allowed: false,
      retryAfterSeconds: secondsUntilToken(userBucket),
      userRemaining: 0,
      globalRemaining: Math.floor(globalBucket.tokens),
    };
  }

  // Consume one token from each
  globalBucket.tokens -= 1;
  userBucket.tokens -= 1;

  return {
    allowed: true,
    retryAfterSeconds: 0,
    userRemaining: Math.floor(userBucket.tokens),
    globalRemaining: Math.floor(globalBucket.tokens),
  };
}

/** Reset all buckets (for testing) */
export function resetGrokRateLimiter(): void {
  userBuckets.clear();
  globalBucket = null;
}

/** Get snapshot of a user's bucket (for debugging / UI) */
export function getUserBucketInfo(userId: string) {
  const bucket = userBuckets.get(userId);
  if (!bucket) return null;
  refill(bucket, Date.now());
  return {
    tokens: Math.floor(bucket.tokens),
    maxTokens: bucket.config.maxTokens,
  };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createBucket(cfg: TokenBucketConfig, now: number): Bucket {
  return { tokens: cfg.maxTokens, lastRefill: now, config: cfg };
}

function refill(bucket: Bucket, now: number): void {
  const elapsed = (now - bucket.lastRefill) / 1000; // seconds
  const tokensToAdd = elapsed * bucket.config.refillRate;
  bucket.tokens = Math.min(bucket.config.maxTokens, bucket.tokens + tokensToAdd);
  bucket.lastRefill = now;
}

function secondsUntilToken(bucket: Bucket): number {
  if (bucket.tokens >= 1) return 0;
  const deficit = 1 - bucket.tokens;
  return Math.ceil(deficit / bucket.config.refillRate);
}

// ---------------------------------------------------------------------------
// Periodic cleanup of stale user buckets (every 10 min)
// ---------------------------------------------------------------------------

if (typeof window === 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [userId, bucket] of userBuckets.entries()) {
      // If a bucket has been idle for >5 min, remove it
      if (now - bucket.lastRefill > 5 * 60 * 1000) {
        userBuckets.delete(userId);
      }
    }
  }, 10 * 60 * 1000);
}
