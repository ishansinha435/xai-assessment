/**
 * In-memory circuit breaker for Grok API calls.
 *
 * States:
 *   Closed     → normal operation, requests pass through
 *   Open       → all requests rejected immediately (cooldown active)
 *   Half-Open  → single probe request allowed to test recovery
 *
 * After `failureThreshold` consecutive failures → Open.
 * After `cooldownMs` → Half-Open.
 * If probe succeeds → Closed.
 * If probe fails   → Open again.
 */

import type { CircuitBreakerConfig, CircuitState } from './types';
import { DEFAULT_CIRCUIT_CONFIG } from './types';
import { GrokApiError } from './errors';

interface CircuitBreakerState {
  state: CircuitState;
  consecutiveFailures: number;
  lastFailureAt: number;
  totalFailures: number;
  totalSuccesses: number;
}

// Module-level singleton (persists across requests in the same process)
let circuitState: CircuitBreakerState = {
  state: 'closed',
  consecutiveFailures: 0,
  lastFailureAt: 0,
  totalFailures: 0,
  totalSuccesses: 0,
};

let config: CircuitBreakerConfig = { ...DEFAULT_CIRCUIT_CONFIG };

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Override default config (call at app startup if needed) */
export function configureCircuitBreaker(overrides: Partial<CircuitBreakerConfig>) {
  config = { ...config, ...overrides };
}

/** Get a snapshot of current circuit state (for UI / debugging) */
export function getCircuitState(): Readonly<CircuitBreakerState> {
  // Re-evaluate in case cooldown has elapsed since last check
  maybeTransitionToHalfOpen();
  return { ...circuitState };
}

/**
 * Check whether a request is allowed through the circuit.
 * Throws GrokApiError with code 'circuit_open' if the circuit is open.
 */
export function checkCircuit(): void {
  maybeTransitionToHalfOpen();

  if (circuitState.state === 'open') {
    const retryAfterMs = config.cooldownMs - (Date.now() - circuitState.lastFailureAt);
    throw new GrokApiError(
      `Circuit breaker open – retry after ${Math.ceil(retryAfterMs / 1000)}s`,
      'circuit_open',
      undefined,
      false, // not transient at this instant – caller should not retry immediately
    );
  }

  // half-open or closed → request may proceed
}

/** Record a successful API call. Closes the circuit if half-open. */
export function recordSuccess(): void {
  circuitState.totalSuccesses++;
  circuitState.consecutiveFailures = 0;

  if (circuitState.state === 'half-open') {
    circuitState.state = 'closed';
    console.log('[circuit-breaker] Probe succeeded → circuit CLOSED');
  }
}

/** Record a failed API call. Opens the circuit if threshold is reached. */
export function recordFailure(): void {
  circuitState.totalFailures++;
  circuitState.consecutiveFailures++;
  circuitState.lastFailureAt = Date.now();

  if (
    circuitState.state === 'half-open' ||
    circuitState.consecutiveFailures >= config.failureThreshold
  ) {
    circuitState.state = 'open';
    console.log(
      `[circuit-breaker] Circuit OPENED after ${circuitState.consecutiveFailures} consecutive failures`,
    );
  }
}

/** Reset circuit to initial closed state (e.g. for testing) */
export function resetCircuit(): void {
  circuitState = {
    state: 'closed',
    consecutiveFailures: 0,
    lastFailureAt: 0,
    totalFailures: 0,
    totalSuccesses: 0,
  };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function maybeTransitionToHalfOpen(): void {
  if (
    circuitState.state === 'open' &&
    Date.now() - circuitState.lastFailureAt >= config.cooldownMs
  ) {
    circuitState.state = 'half-open';
    console.log('[circuit-breaker] Cooldown elapsed → circuit HALF-OPEN (probe allowed)');
  }
}
