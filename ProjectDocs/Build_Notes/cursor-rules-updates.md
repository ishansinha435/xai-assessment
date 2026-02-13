# Cursor Rules Updates for Grok SDR System

**Date:** Feb 13, 2026  
**Purpose:** Align Cursor rules with Grok Enterprise SDR project requirements

## Changes Made

### 1. Updated Header & Introduction

**Before:**
```
# Next.js + Supabase + shadcn Development Standards
```

**After:**
```
# Next.js + Supabase + shadcn + Grok AI Development Standards
```

Added xAI Grok API expertise and emphasized production-ready resilience patterns.

---

### 2. Tech Stack Section (Section 1)

**Added AI Integration subsection:**
- xAI Grok API (server-side only)
- Environment variable requirements (XAI_API_KEY)
- Centralized client wrapper mandate

**Added Required Dependencies:**
- `zod` explicitly listed as REQUIRED for validation
- No additional AI libraries without justification

---

### 3. TypeScript Rules (Section 5)

**Added Zod Validation subsection:**
- Zod usage patterns for forms, API payloads, AI outputs
- Schema organization in `/src/lib/validators/`
- Type inference best practices
- `.strict()` and `.transform()` guidance

---

### 4. NEW SECTION: AI / Grok Integration Rules (Section 6.5)

**Comprehensive production patterns for AI integration:**

#### Core Principles
- Never call Grok from client components
- Server-side only (Server Actions/Route Handlers)
- Never expose XAI_API_KEY to client

#### Validation (Zod Schemas)
- Strict schemas for all Grok outputs
- Single repair attempt on parse failure
- Graceful fallback if repair fails
- Never pass unvalidated AI outputs to UI

#### Retries with Exponential Backoff
- Retry transient errors (429, 503, timeout)
- Backoff schedule: 1s, 2s, 4s
- Max 3 attempts
- No retry on permanent errors (400, 401)

#### Circuit Breaker Pattern
- Track consecutive failures
- Open after 5 failures for 60s cooldown
- States: Closed, Open, Half-Open
- Half-Open probe request for recovery testing

#### Rate Limiting
- Per-user and global limits
- Token bucket algorithm
- 429 status with Retry-After header
- Log rate limit events

#### Graceful Degradation
- Fallback logic when Grok unavailable
- Template responses, cached outputs
- Mark degraded operations in activity log
- User-facing "degraded mode" banner

#### Cost Controls
- Concise prompts (minimal context)
- Clamp max_tokens per request type
- Artifact reuse (store and pass forward)
- Log token usage and cost estimates

#### Structured Chaining
- Sequential execution with context passing
- Immediate storage after each step
- Halt chain on any step failure
- Pass structured JSON (not raw text)

---

### 5. Documentation Section (Section 10)

**Added Evaluation Documentation subsection:**
- Test case documentation in `/ProjectDocs/Build_Notes/evaluation.md`
- Metrics: accuracy, relevance (0-5), latency, token count
- Failure analysis with tags (hallucination, low_specificity, wrong_tone, missing_context)
- Prompt iteration recommendations based on failure patterns

---

### 6. Dependency Discipline (Section 11)

**Added explicit allowlist and discouraged list:**

**Approved:**
- `zod` (REQUIRED)
- shadcn/ui components
- No other dependencies without justification

**Discouraged:**
- Lodash (use native methods)
- Moment.js (use native Date)
- Axios (use native fetch)
- Winston/Bunyan (use JSON console logs)

---

### 7. NEW SECTION: Demo Quality Standards (Section 13)

**4-hour constraint awareness:**

#### Prioritization
- Core demo flow perfection > feature breadth
- Production-quality patterns (validation, retries, degradation)
- Visible resilience mechanisms
- Clear, actionable error messages

#### Demo-Ready Feature Criteria
- Happy path works reliably (tested end-to-end)
- Graceful failure paths (no crashes)
- Loading states present
- Immediate user feedback (toasts)
- Activity logging captures all operations

#### Acceptable Shortcuts
- In-memory circuit breaker state
- Hardcoded config values
- Simple text search
- Single-user auth
- Mock email sending

#### Not Acceptable (Even for Demo)
- Unvalidated AI outputs
- Missing error handling
- Exposed secrets in client code
- Missing RLS policies
- Non-responsive UI

---

## Impact

These updates ensure:
1. **Production-ready AI integration** with circuit breakers, retries, validation
2. **Clear guidance** on acceptable demo shortcuts vs. non-negotiables
3. **Explicit requirements** for Zod validation throughout the stack
4. **Cost controls** for Grok API usage (token limits, artifact reuse)
5. **Evaluation framework** for LLM output quality assessment

The rules now serve as a complete contract for building the Grok SDR system within the 4-hour constraint while maintaining production engineering quality.

---

## Next Steps

With updated rules in place:
1. Begin Milestone 0 (Foundation setup)
2. Implement data layer with RLS (Milestone 1)
3. Build leads CRUD interface (Milestone 2)
4. Implement Grok client wrapper with all resilience patterns (Milestone 3)
5. Build AI chain (qualify → score → outreach) (Milestone 4)
6. Add pipeline progression and activity timeline (Milestone 5)
7. Implement model evaluation framework (Milestone 6)
8. Package with Docker and finalize docs (Milestone 7)
