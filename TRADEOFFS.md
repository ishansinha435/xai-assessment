# Trade-offs & Design Decisions

This document captures the key design decisions made during the 4-hour build of the Grok Enterprise SDR System, including what was chosen, what was traded away, and why.

---

## 1. Sequential AI Chain (Not Parallel)

**Decision:** Qualify → Score → Outreach runs sequentially, each step waits for the prior step to complete.

**Pro:**
- Context coherence — score uses qualification output, outreach references both
- Simpler error handling — halt chain on any step failure
- Easier debugging — clear linear flow in activity log

**Con:**
- Slower total latency (~15-35s for all 3 steps vs ~5-10s if parallelized)

**Rationale:** For SDR use cases, output quality matters more than speed. Each step needs prior context to produce accurate results. A user triggers the chain once per lead and can wait 30 seconds.

---

## 2. In-Memory Circuit Breaker (Not Redis)

**Decision:** Circuit breaker state stored in a module-level variable (single Node.js process).

**Pro:**
- Zero infrastructure dependencies
- Instant setup, demo-ready

**Con:**
- State lost on server restart
- Doesn't work across multiple instances/workers

**Rationale:** 4-hour demo constraint. For production, use Redis or a database-backed circuit breaker. The pattern and behavior are identical; only the storage layer changes.

---

## 3. Zod Repair Attempt (Not Immediate Fallback)

**Decision:** On invalid JSON from Grok, ask Grok once to fix it before falling back to templates.

**Pro:**
- Recovers from minor JSON syntax errors (common with LLMs)
- Handles markdown code fences, trailing commas, missing quotes

**Con:**
- Adds latency (~2-5s extra) and token cost for the repair call
- Repair may also fail

**Rationale:** Significantly improves success rate. Most failures are fixable formatting issues, not content problems. Single attempt keeps cost bounded.

---

## 4. Two Model Variants (Not 3+)

**Decision:** Evaluate across 2 Grok models (`grok-3`, `grok-3-mini`), not more.

**Pro:**
- Faster evaluation runs
- Less API cost
- Clear A/B comparison

**Con:**
- Less comprehensive model comparison

**Rationale:** 2 models is sufficient to demonstrate the evaluation methodology and produce actionable recommendations. Adding more models would multiply API calls linearly.

---

## 5. Hardcoded Test Cases (Not Dynamic)

**Decision:** 12 hardcoded test cases in code for model evaluation, not user-created or dynamically generated.

**Pro:**
- Reproducible benchmarks across runs and devices
- Known expected outputs for scoring
- No dependency on user data

**Con:**
- Can't evaluate on novel scenarios without code changes

**Rationale:** The evaluation framework demonstrates methodology. Hardcoded cases ensure consistent, comparable results across demo sessions. A "seed" button populates them in the database for the current user.

---

## 6. Supabase Auth (Not Custom Auth)

**Decision:** Use Supabase's built-in email/password authentication.

**Pro:**
- Zero auth code to maintain
- Secure by default (bcrypt, JWTs, session management)
- Integrates seamlessly with RLS policies

**Con:**
- Coupled to Supabase ecosystem
- Less control over auth flow

**Rationale:** Auth is infrastructure, not a differentiator for this demo. Supabase Auth is production-grade and eliminates an entire class of security bugs.

---

## 7. In-Memory Rate Limiting (Not Redis/Upstash)

**Decision:** Token bucket rate limiter using in-memory Maps.

**Pro:**
- No external dependencies
- Sub-millisecond latency
- Simple implementation

**Con:**
- State lost on restart
- Per-process only (no sharing across workers)

**Rationale:** Acceptable for single-container demo. The algorithm and behavior are production-correct; only the storage layer would change for multi-instance deployment.

---

## 8. Server Actions (Not API Routes)

**Decision:** Use Next.js Server Actions for all mutations instead of REST API routes.

**Pro:**
- Type-safe end-to-end (TypeScript from client to server)
- Automatic serialization/deserialization
- No boilerplate for fetch calls
- Built-in revalidation with `revalidatePath`

**Con:**
- Harder to test in isolation vs REST endpoints
- Less familiar pattern for traditional API consumers

**Rationale:** Server Actions are the idiomatic pattern for Next.js App Router. They reduce boilerplate significantly and provide type safety that REST routes lack.

---

## 9. Simple Text Search (Not Full-Text Search)

**Decision:** Client-side filtering on name/company/title, no Postgres full-text search.

**Pro:**
- Zero setup, works immediately
- Fast for small datasets (<100 leads)

**Con:**
- Doesn't scale to large datasets
- No fuzzy matching

**Rationale:** Demo dataset will have <20 leads. Full-text search adds complexity (pg_trgm extension, index management) with no visible benefit for the demo.

---

## 10. Email Drafts Only (Not Real Sending)

**Decision:** Generate outreach emails as drafts. No SMTP integration.

**Pro:**
- No email infrastructure needed
- No risk of accidental sends during demo
- Simpler scope

**Con:**
- Can't demonstrate actual delivery

**Rationale:** The AI's value is in the personalization quality, not the delivery mechanism. Showing the generated email with personalization reasoning is more impressive than "email sent" confirmation.

---

## 11. Docker with Hosted Supabase (Not Local Supabase)

**Decision:** Docker container runs only the Next.js app. Database and auth remain on hosted Supabase.

**Pro:**
- Much simpler Docker setup (single container)
- No Postgres/GoTrue containers to manage
- Database already has data and RLS policies

**Con:**
- Requires internet connectivity
- Dependent on Supabase cloud availability

**Rationale:** Running Supabase locally requires 7+ Docker containers (Postgres, GoTrue, PostgREST, Realtime, Storage, Kong, Studio). This would massively complicate the Docker setup for minimal demo benefit.

---

## Scaling Considerations (Not Implemented)

If scaling to production, these changes would be prioritized:

1. **Async Job Queue** — Move AI chain to background jobs (Bull, Inngest) for bulk processing
2. **Redis State** — Circuit breaker + rate limiter backed by Redis for multi-instance
3. **Postgres Full-Text Search** — Enable `pg_trgm` for fuzzy search
4. **Cost Dashboard** — Real-time Grok API spend tracking + alerts
5. **Multi-Model Router** — Auto-select model based on task type and eval results
6. **Caching** — Redis cache for repeat qualification of same lead data
7. **Monitoring** — Sentry + structured logging for observability
