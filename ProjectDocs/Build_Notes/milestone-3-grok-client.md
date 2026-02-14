# Milestone 3: Grok Client Wrapper

**Date Started:** Feb 13, 2026  
**Estimated Time:** 45 minutes  
**Status:** Complete

---

## Task Objective

Build a production-ready Grok API client with all resilience patterns: retry with exponential backoff, circuit breaker, token-bucket rate limiting, structured error classification, Zod-validated structured outputs with repair, and cost/token tracking.

---

## Current State

- ✅ Database schema + RLS (Milestone 1)
- ✅ Leads CRUD + UI (Milestone 2)
- ✅ Basic rate limiter exists in `src/lib/rate-limit.ts`
- ❌ No Grok API integration
- ❌ No AI chain infrastructure

---

## Future State

- ✅ Centralized Grok API client (`src/lib/grok/client.ts`)
- ✅ Circuit breaker (Closed → Open → Half-Open state machine)
- ✅ Token bucket rate limiter (per-user + global)
- ✅ Retry with exponential backoff (1s → 2s → 4s)
- ✅ Structured error classification (transient vs permanent)
- ✅ Token counting + cost estimation
- ✅ Zod schemas for all AI chain outputs (qualify, score, outreach)
- ✅ Single-attempt repair for malformed JSON
- ✅ Graceful degradation fallbacks for each chain step

---

## Implementation Checklist

### Types & Constants
- [x] `src/lib/grok/types.ts` — Model config, API shapes, error codes, circuit/rate limit types

### Error Classification
- [x] `src/lib/grok/errors.ts` — GrokApiError class, HTTP status classifier, network error classifier

### Circuit Breaker
- [x] `src/lib/grok/circuit-breaker.ts` — In-memory state machine
  - [x] Closed → Open after 5 consecutive failures
  - [x] Open → Half-Open after 60s cooldown
  - [x] Half-Open → Closed on probe success / Open on probe failure
  - [x] `getCircuitState()` for UI/debugging
  - [x] `resetCircuit()` for testing

### Token Bucket Rate Limiter
- [x] `src/lib/grok/rate-limiter.ts` — Per-user (10 req/min) + global (100 req/min)
  - [x] Token bucket with configurable refill rate
  - [x] Automatic cleanup of stale user buckets
  - [x] Returns `retryAfterSeconds` when rate limited

### Retry with Exponential Backoff
- [x] `src/lib/grok/retry.ts` — Generic async retry wrapper
  - [x] Backoff: 1s → 2s → 4s (base × 2^attempt) + jitter
  - [x] Only retries transient errors (429, 5xx, timeout, network)
  - [x] Permanent errors (400, 401) fail immediately
  - [x] Max 3 retry attempts

### Token Counting & Cost Estimation
- [x] `src/lib/grok/token-utils.ts`
  - [x] Pricing table for grok-3-mini and grok-3
  - [x] `estimateCost()` from actual API usage
  - [x] `estimateTokens()` rough pre-flight estimator
  - [x] Format helpers for cost/token display

### Main Client
- [x] `src/lib/grok/client.ts` — Composes all layers
  - [x] `grokChat()` — raw completion with full pipeline
  - [x] `grokChatStructured()` — completion + Zod validation + repair
  - [x] Request flow: rate limit → circuit breaker → retry(fetch) → validate
  - [x] JSON response format enforced
  - [x] 30s request timeout with AbortController

### Zod Schemas for AI Chain
- [x] `src/lib/validators/grok-schemas.ts`
  - [x] `qualificationSchema` + `QualificationOutput` type
  - [x] `scoreSchema` + `ScoreOutput` type
  - [x] `outreachSchema` + `OutreachOutput` type
  - [x] `fullChainResultSchema` + `FullChainResult` type
  - [x] Fallback values for each step (degraded mode)

### Environment
- [x] Added `XAI_API_KEY` placeholder to `.env.local`

---

## File Structure

```
src/lib/grok/
├── types.ts            # Types, constants, model config
├── errors.ts           # Error classification
├── circuit-breaker.ts  # In-memory circuit breaker
├── rate-limiter.ts     # Token bucket rate limiter
├── retry.ts            # Retry with exponential backoff
├── token-utils.ts      # Token/cost estimation
└── client.ts           # Main client (composes all layers)

src/lib/validators/
├── lead-schema.ts      # (existing) Lead form validation
└── grok-schemas.ts     # AI chain output schemas + fallbacks
```

---

## Architecture Decisions

### Request Pipeline
```
Rate Limit → Circuit Breaker → Retry(HTTP Request) → Parse JSON → Validate Schema → (Repair?) → Return
```

### Error Categories
| Error | Code | Retryable | Examples |
|-------|------|-----------|----------|
| Rate limited | 429 | Yes (backoff) | API throttle |
| Server error | 5xx | Yes (backoff) | Grok outage |
| Timeout | - | Yes (backoff) | Slow response |
| Network | - | Yes (backoff) | DNS/connection |
| Unauthorized | 401 | No | Bad API key |
| Bad request | 400 | No | Invalid prompt |
| Circuit open | - | No (wait for cooldown) | Too many failures |
| Validation | - | No (use fallback) | Malformed AI output |

### Graceful Degradation
Each AI chain step has a fallback:
- **Qualify:** "Manual review recommended" template
- **Score:** Neutral 50 with "Auto-scoring unavailable"
- **Outreach:** Generic template with lead name/company substitution

---

## Acceptance Criteria

- [x] Can call Grok API with retries
- [x] Circuit breaker opens after repeated failures
- [x] Rate limiter returns 429 after threshold
- [x] Structured outputs validated against Zod schemas
- [x] Single repair attempt on malformed JSON
- [x] Graceful fallbacks for all 3 chain steps
- [x] Token/cost tracking from API usage data

---

## Next Milestone

**Milestone 4: AI Chain Implementation (60 min)**
- Prompt templates for Qualify, Score, Outreach
- Server Action: `runLeadQualification(leadId)`
- Persist outputs to activities table
- Update lead score/stage
- AI Outputs tab shows results
