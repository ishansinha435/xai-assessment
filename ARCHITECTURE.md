# Architecture — Grok Enterprise SDR System

## System Overview

The Grok SDR System is a full-stack application that uses xAI's Grok API to automate enterprise sales development workflows. It follows a layered architecture with clear separation between UI, business logic, AI integration, and data persistence.

```
┌─────────────────────────────────────────────────────────────┐
│                     Next.js App Router                       │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Leads   │  │  Lead    │  │   Eval   │  │ Settings │   │
│  │Dashboard │  │  Detail  │  │   Page   │  │   Page   │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────────┘   │
│       │              │              │                         │
│  ─────┴──────────────┴──────────────┴───── Server Actions ── │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Grok Client (lib/grok/)                  │   │
│  │  ┌───────┐  ┌──────────┐  ┌───────┐  ┌──────────┐  │   │
│  │  │ Rate  │→│ Circuit  │→│Retry  │→│  Grok   │  │   │
│  │  │Limiter│  │ Breaker  │  │ Logic │  │   API   │  │   │
│  │  └───────┘  └──────────┘  └───────┘  └──────────┘  │   │
│  │                                                      │   │
│  │  ┌──────────────┐  ┌──────────────────────────────┐  │   │
│  │  │ Zod Validate │  │ Repair → Fallback Pipeline   │  │   │
│  │  └──────────────┘  └──────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                  Supabase Client                      │   │
│  │  Auth │ Postgres (RLS) │ Server/Browser instances     │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### AI Chain: Qualify → Score → Outreach

```
User clicks "Run Grok Chain"
        │
        ▼
┌─────────────────┐
│  Server Action   │  (src/app/(dashboard)/leads/[id]/actions.ts)
│  Auth + Fetch    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────┐
│  Step 1: Qualify │────▶│ Grok API     │
│  (prompt.ts)     │     │ grok-3       │
└────────┬────────┘     └──────┬───────┘
         │                      │
         │  ◀── Validate (Zod) ─┘
         │  ◀── Repair if needed
         │  ◀── Fallback if failed
         │
         ▼
┌─────────────────┐     ┌──────────────┐
│  Step 2: Score   │────▶│ Grok API     │
│  + qual context  │     │ grok-3       │
└────────┬────────┘     └──────┬───────┘
         │                      │
         │  ◀── Validate (Zod) ─┘
         │
         ▼
┌─────────────────┐     ┌──────────────┐
│  Step 3: Outreach│────▶│ Grok API     │
│  + qual + score  │     │ grok-3       │
└────────┬────────┘     └──────┬───────┘
         │                      │
         │  ◀── Validate (Zod) ─┘
         │
         ▼
┌─────────────────┐
│  Store results   │  → activities table (3 rows)
│  Update lead     │  → leads table (score, stage)
│  Revalidate path │  → UI refreshes
└─────────────────┘
```

Each step passes its structured JSON output to the next step as context. If any step fails after retries and repair, a typed fallback is used and the activity is marked as `degraded`.

---

## Module Design

### `/src/lib/grok/` — AI Client Layer

| Module | Responsibility |
|--------|---------------|
| `client.ts` | Main entry point. `grokChat()` and `grokChatStructured()` compose all resilience layers |
| `circuit-breaker.ts` | In-memory state machine: Closed → Open → Half-Open |
| `rate-limiter.ts` | Token bucket algorithm for per-user and global rate limits |
| `retry.ts` | Exponential backoff wrapper (1s, 2s, 4s, max 3 attempts) |
| `errors.ts` | HTTP and network error classification (transient vs permanent) |
| `prompts.ts` | Prompt templates for Qualify, Score, Outreach steps |
| `token-utils.ts` | Token counting and cost estimation |
| `types.ts` | Shared types, model configs, rate limit configs |

### `/src/lib/validators/` — Validation Layer

| Module | Responsibility |
|--------|---------------|
| `grok-schemas.ts` | Zod schemas for all 3 AI chain outputs + typed fallbacks |
| `lead-schema.ts` | Zod schema for lead form validation |

### `/src/lib/eval/` — Evaluation Framework

| Module | Responsibility |
|--------|---------------|
| `test-cases.ts` | 12 hardcoded test cases across 4 categories |
| `scoring.ts` | Metrics calculation (accuracy, relevance, concept coverage) + failure tagging |

---

## Database Schema

4 tables, all with RLS policy: `owner_id = auth.uid()`

```
leads                  activities              eval_cases           eval_results
─────                  ──────────              ──────────           ────────────
id (PK)                id (PK)                 id (PK)              id (PK)
owner_id (FK)          owner_id (FK)           owner_id (FK)        owner_id (FK)
full_name              lead_id (FK→leads)      name                 case_id (FK→eval_cases)
email                  type                    category             model
company                payload (JSONB)         input (JSONB)        output (JSONB)
title                  status                  expected (JSONB)     scores (JSONB)
linkedin_url           model                   notes                latency_ms
source                 latency_ms                                   tokens_in / tokens_out
stage                  tokens_in / tokens_out                       cost_est_usd
score                  cost_est_usd                                 failure_tags (TEXT[])
notes                  created_at                                   created_at
last_qualified_at
created_at / updated_at
```

### Activity Types
`lead_created`, `stage_changed`, `note_added`, `grok_qualify`, `grok_score`, `grok_outreach`, `eval_run`, `degraded_mode`

---

## Resilience Architecture

```
Request
  │
  ▼
┌──────────────┐   429 → Retry-After header
│ Rate Limiter │──▶ Token bucket: 10/min per user, 100/min global
└──────┬───────┘
       │ allowed
       ▼
┌──────────────┐   Circuit open → immediate fallback
│ Circuit      │──▶ Open after 5 failures, cooldown 60s
│ Breaker      │   Half-open: probe 1 request
└──────┬───────┘
       │ closed
       ▼
┌──────────────┐   Transient error → retry (1s, 2s, 4s)
│ Retry Logic  │──▶ Max 3 attempts
│              │   Permanent error → fail immediately
└──────┬───────┘
       │ success
       ▼
┌──────────────┐   Valid JSON? → return data
│ Zod Validate │──▶ Invalid? → single repair attempt
│              │   Still invalid? → typed fallback
└──────────────┘
```

### Fallback Values

| Step | Fallback |
|------|----------|
| Qualify | "Manual review recommended" + empty signals |
| Score | Neutral 50/100, 0% confidence |
| Outreach | Generic template with name/company substitution |

---

## Frontend Architecture

- **React Server Components** by default for data fetching
- **Client Components** only for interactive UI (forms, dialogs, state management)
- **Server Actions** for all mutations (create lead, run AI chain, change stage, save notes)
- **shadcn/ui** for all UI primitives (no custom replacements)
- **revalidatePath** for data refresh after mutations

### Page Structure

| Route | Type | Purpose |
|-------|------|---------|
| `/login`, `/signup` | Static | Auth pages |
| `/leads` | Dynamic | Leads dashboard with table + search |
| `/leads/[id]` | Dynamic | Lead detail with tabs (Overview, AI Outputs, Activity) |
| `/eval` | Dynamic | Model evaluation dashboard |
| `/settings` | Static | Configuration page |

---

## Deployment

### Docker (Production)

Multi-stage build optimized for size:

1. **deps** — Install node_modules
2. **builder** — Build Next.js with standalone output
3. **runner** — Minimal Alpine image with only production artifacts

Final image size: ~150MB (vs ~1GB unoptimized)

### Environment

Public variables (`NEXT_PUBLIC_*`) are baked into the client bundle at build time via Docker build args. Server-only variables (`XAI_API_KEY`) are passed at runtime via `docker-compose.yml`.
