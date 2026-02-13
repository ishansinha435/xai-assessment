# Grok Enterprise SDR System — Project Context

## Executive Summary

This project builds a production-ready Grok-powered Sales Development Representative (SDR) prototype that demonstrates xAI's capability to qualify leads, score opportunities, and generate personalized outreach at scale. The system emphasizes robust engineering patterns (validation, retries, circuit breaking, rate limiting) alongside a lightweight evaluation framework comparing Grok model variants. This is a 4-hour technical demo designed to impress enterprise sales leadership with both AI capabilities and production engineering maturity.

**Success Criteria:** A working end-to-end demo where a user can create a lead, trigger an AI-powered qualification chain, view structured outputs with reasoning, progress the lead through pipeline stages, and evaluate Grok performance across multiple models with actionable recommendations for prompt iteration.

---

## Product Vision

### North Star Demo Flow (Must Work Flawlessly)

1. **Create/Import Lead** → Add lead with company, name, title, contact info
2. **Run AI Chain** → Trigger Qualify → Score → Outreach sequence
3. **View Results** → See structured qualification reasoning, numerical score with breakdown, personalized email draft
4. **Pipeline Progression** → Move lead through stages (New → Qualified → Outreach → Meeting) with activity timeline
5. **Model Evaluation** → Run test cases across 2 Grok variants, view metrics table, read prompt iteration recommendations

### Target Audience

- **Primary:** Enterprise sales leadership evaluating AI-powered sales automation
- **Secondary:** Solutions engineers assessing technical robustness and integration patterns

### Quality Principle

**Fewer features that work exceptionally well > more features that are brittle.**

Focus on rock-solid core flows with visible resilience mechanisms rather than extensive feature breadth.

---

## Scope Definition

### In Scope (MVP)

- **Grok Integration:** Multi-step chaining (Qualify → Score → Outreach) with context passing
- **Lead Management:** CRUD operations with basic text search/filter
- **Pipeline Stages:** Configurable stages (env-based) with stage progression UI
- **Activity Logging:** Append-only audit trail of all lead interactions and AI operations
- **Email Outreach:** Grok-generated personalized email subject + body
- **Model Evaluation:** 10-12 test cases across 2 Grok variants with metrics (accuracy, relevance, latency, token count)
- **Production Patterns:** Validation (Zod), retries with exponential backoff, circuit breaker, rate limiting, graceful degradation
- **Documentation:** Setup guide, architecture overview, trade-offs document, troubleshooting guide
- **Deployment:** Dockerfile + docker-compose.yml for reproducible local run

### Explicitly Out of Scope

- Real email sending / SMTP integration (drafts only)
- LinkedIn DM outreach (email only for MVP)
- Calendar integration / meeting scheduling (manual mock)
- Multi-tenant organizations / team permissions (single-user auth sufficient)
- Advanced analytics dashboards (eval page is the analytics)
- Real-time collaboration features
- Full-text search infrastructure (simple text filter is fine)
- Supabase Storage for attachments (no file uploads needed)
- Complex YAML/JSON config editor UI (hardcoded + env vars for demo)

---

## Architecture

### Tech Stack

**Frontend:**
- Next.js 15+ App Router (TypeScript, React Server Components)
- Tailwind CSS
- shadcn/ui (Button, Card, Table, Badge, Dialog, Form, Tabs, Select, Toast, Label, Input)
- lucide-react for icons

**Backend:**
- Supabase Auth (email/password or magic link)
- Supabase Postgres with Row Level Security (RLS)
- Next.js Server Actions + Route Handlers for server-side logic

**AI Integration:**
- xAI Grok API (called server-side only, never from client)
- Models: `grok-beta`, `grok-vision-beta` (or latest available variants)

**Key Dependencies:**
- `@supabase/supabase-js`, `@supabase/ssr`
- `zod` (validation + response parsing)
- No additional backend frameworks

### Module Structure

```
/src
├── app/                          # Next.js App Router pages
│   ├── (auth)/                   # Auth pages (login, signup)
│   ├── leads/                    # Leads dashboard + detail pages
│   ├── eval/                     # Evaluation page
│   ├── settings/                 # Settings page (minimal)
│   └── api/                      # Route handlers (if needed)
├── components/
│   ├── ui/                       # shadcn primitives (DO NOT hand-roll)
│   ├── leads/                    # Lead table, detail cards, forms
│   ├── pipeline/                 # Stage selector, activity timeline
│   └── eval/                     # Evaluation results table, metrics cards
├── lib/
│   ├── supabase/                 # Server + client instances
│   ├── grok/                     # Grok client wrapper (retries, breaker, rate limit)
│   ├── validators/               # Zod schemas for leads, AI outputs, configs
│   ├── eval/                     # Evaluation runner + scoring utilities
│   └── utils.ts                  # Shared helpers
├── types/                        # Shared TypeScript types
└── middleware.ts                 # Auth middleware

/ProjectDocs
├── contexts/
│   └── projectContext.md         # This document
├── Build_Notes/                  # Incremental milestone notes
└── ARCHITECTURE.md               # Technical deep-dive (separate doc)
```

### Data Flow Diagram

```mermaid
flowchart TD
    User[User Interface RSC] -->|Server Action| Auth[Auth Check Supabase]
    Auth -->|Authenticated| RateLimit[Rate Limiter]
    RateLimit -->|Within Limits| GrokClient[Grok API Client]
    
    GrokClient -->|1. Qualify| Validate1[Validate with Zod]
    Validate1 -->|Valid JSON| Store1[Store to activities table]
    Validate1 -->|Invalid| Repair1[Single Repair Attempt]
    Repair1 -->|Still Invalid| Fallback1[Graceful Fallback]
    
    Store1 -->|Context Passing| GrokClient2[2. Score]
    GrokClient2 --> Validate2[Validate with Zod]
    Validate2 --> Store2[Store score + breakdown]
    
    Store2 -->|Context Passing| GrokClient3[3. Outreach]
    GrokClient3 --> Validate3[Validate Email Format]
    Validate3 --> Store3[Store outreach draft]
    
    Store3 --> UpdateLead[Update Lead Stage/Score]
    UpdateLead --> Response[Return Typed Result to UI]
```

### Resilience Layers

```mermaid
flowchart LR
    Request[API Request] --> RL[Rate Limiter<br/>Token Bucket]
    RL -->|Allowed| CB[Circuit Breaker<br/>State: Closed/Open/Half-Open]
    CB -->|Closed| Retry[Retry Logic<br/>Exponential Backoff]
    Retry -->|Success| API[Grok API]
    Retry -->|Transient Error| Backoff[Wait & Retry]
    Retry -->|Permanent Error| Fallback[Graceful Fallback]
    CB -->|Open| Fallback
    API -->|Response| Validate[Schema Validation]
    Validate -->|Valid| Success[Success Path]
    Validate -->|Invalid| RepairAttempt[Single Repair]
    RepairAttempt -->|Fixed| Success
    RepairAttempt -->|Failed| Fallback
```

---

## Data Model

All tables include standard fields:
- `id` (uuid, primary key)
- `owner_id` (uuid, references auth.users)
- `created_at` (timestamptz, default now())
- `updated_at` (timestamptz, default now())

**RLS Policy (All Tables):** `owner_id = auth.uid()` for SELECT, INSERT, UPDATE, DELETE

### Tables

#### `leads`

Core lead/contact information.

```sql
CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL,
  title TEXT,
  linkedin_url TEXT,
  source TEXT, -- 'inbound', 'outbound', 'referral'
  
  stage TEXT NOT NULL DEFAULT 'new', -- 'new', 'qualified', 'outreach', 'meeting', 'closed_won', 'closed_lost'
  score INTEGER, -- 0-100
  last_qualified_at TIMESTAMPTZ,
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_leads_owner_stage ON leads(owner_id, stage);
CREATE INDEX idx_leads_owner_updated ON leads(owner_id, updated_at DESC);
```

#### `activities`

Append-only audit log of all lead interactions and AI operations.

```sql
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  
  type TEXT NOT NULL, -- 'lead_created', 'stage_changed', 'grok_qualify', 'grok_score', 'grok_outreach', 'eval_run', 'degraded_mode'
  payload JSONB NOT NULL, -- Structured output, diffs, metadata
  status TEXT NOT NULL, -- 'success', 'failed', 'degraded'
  
  model TEXT, -- Grok model variant used
  latency_ms INTEGER,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_est_usd NUMERIC(10, 6),
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activities_lead ON activities(lead_id, created_at DESC);
CREATE INDEX idx_activities_owner_type ON activities(owner_id, type);
```

#### `eval_cases`

Test dataset for model evaluation.

```sql
CREATE TABLE eval_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- 'qualification', 'outreach', 'edge_case', 'ambiguity'
  input JSONB NOT NULL, -- Lead data + context
  expected JSONB NOT NULL, -- Rubric/checklist for scoring
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `eval_results`

Results from evaluation runs across different models.

```sql
CREATE TABLE eval_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES eval_cases(id) ON DELETE CASCADE,
  
  model TEXT NOT NULL,
  output JSONB NOT NULL, -- Full AI output
  scores JSONB NOT NULL, -- { accuracy: 1.0, relevance: 4, ... }
  
  latency_ms INTEGER,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_est_usd NUMERIC(10, 6),
  
  failure_tags TEXT[], -- ['hallucination', 'low_specificity', 'wrong_tone', 'missing_context']
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_eval_results_case_model ON eval_results(case_id, model);
```

### Entity Relationships

```mermaid
erDiagram
    auth_users ||--o{ leads : owns
    auth_users ||--o{ activities : owns
    auth_users ||--o{ eval_cases : owns
    auth_users ||--o{ eval_results : owns
    
    leads ||--o{ activities : "logged in"
    eval_cases ||--o{ eval_results : "evaluated by"
    
    leads {
        uuid id PK
        uuid owner_id FK
        text full_name
        text email
        text company
        text stage
        int score
    }
    
    activities {
        uuid id PK
        uuid owner_id FK
        uuid lead_id FK
        text type
        jsonb payload
        text status
    }
    
    eval_cases {
        uuid id PK
        uuid owner_id FK
        text category
        jsonb input
        jsonb expected
    }
    
    eval_results {
        uuid id PK
        uuid owner_id FK
        uuid case_id FK
        text model
        jsonb scores
        text[] failure_tags
    }
```

---

## Grok Integration Strategy

### Three-Step AI Chain

#### Step 1: Qualify (Structured Output)

**Input:**
- Lead fields (name, company, title, email, source)
- Product context (static description of what we sell)
- Minimal company research signals (optional: industry, size from input)

**Prompt Template (High-Level):**
```
You are an expert SDR. Analyze this lead and determine if they're a good fit.

Lead: {lead_json}
Product: {product_description}

Return JSON with:
- summary (2-3 sentences)
- fit_signals (array of reasons they might care)
- missing_info (array of gaps)
- risk_flags (array of concerns)
- recommended_next_step (string)
```

**Zod Schema:**
```typescript
z.object({
  summary: z.string(),
  fit_signals: z.array(z.string()),
  missing_info: z.array(z.string()),
  risk_flags: z.array(z.string()),
  recommended_next_step: z.string()
})
```

#### Step 2: Score (Structured Output)

**Input:**
- Lead fields
- Qualification output from Step 1
- Scoring rubric (weights from config/env)

**Prompt Template:**
```
Score this lead 0-100 based on the qualification analysis and rubric.

Lead: {lead_json}
Qualification: {qualify_output}
Rubric: {rubric_json}

Return JSON with:
- score (0-100)
- score_breakdown (array of {factor, points, reasoning})
- confidence (0-1)
- rationale (2-3 sentences)
```

**Zod Schema:**
```typescript
z.object({
  score: z.number().int().min(0).max(100),
  score_breakdown: z.array(z.object({
    factor: z.string(),
    points: z.number(),
    reasoning: z.string()
  })),
  confidence: z.number().min(0).max(1),
  rationale: z.string()
})
```

#### Step 3: Outreach (Semi-Structured)

**Input:**
- Lead fields
- Qualification output
- Score output
- Tone settings (professional, friendly, concise)

**Prompt Template:**
```
Write a personalized email to this lead.

Lead: {lead_json}
Qualification: {qualify_summary}
Score: {score} ({rationale})
Tone: {tone}

Return JSON with:
- subject (string, < 60 chars)
- body (string, 3-4 paragraphs)
- personalization_bullets (array of what you personalized)
- cta_variants (array of 2-3 CTA options)
```

**Zod Schema:**
```typescript
z.object({
  subject: z.string().max(80),
  body: z.string(),
  personalization_bullets: z.array(z.string()),
  cta_variants: z.array(z.string()).optional()
})
```

### Cost Controls

1. **Short Prompts:** Minimal context, no lengthy examples in prompts
2. **Max Tokens:** Clamp response size per step (qualify: 500, score: 400, outreach: 600)
3. **Artifact Reuse:** Store outputs in `activities` table, pass forward without re-querying
4. **Context Hash:** Optional deterministic caching (hash input → return cached output if same)

### Context Passing Approach

- Chain executes sequentially in a single Server Action
- Each step's output stored in `activities` immediately
- Next step receives prior outputs as structured JSON (not raw text)
- If any step fails, log failure activity and halt chain (or use fallback)

---

## Model Evaluation Framework

### Deliverables

1. **Test Dataset:** 10-12 cases stored in `eval_cases` table
2. **Model Variants:** Test across 2 Grok models (e.g., `grok-beta` vs `grok-vision-beta`)
3. **Metrics Collected:**
   - **Accuracy:** Schema validity (pass/fail), required fields present, score in expected range
   - **Relevance:** Manual 0-5 rubric score (how well does output match expected criteria?)
   - **Latency:** Milliseconds per operation
   - **Token Count:** Input + output tokens, estimated cost
4. **Failure Analysis:** Tag each failure with categories (hallucination, low_specificity, wrong_tone, missing_context)
5. **Recommendations:** 2-3 actionable prompt improvements based on failure patterns

### Test Case Categories

- **Normal Qualification** (4 cases): Standard B2B leads with clear signals
- **Edge Cases** (3 cases): Missing info, ambiguous title, unclear company
- **Outreach Quality** (3 cases): Personalization depth, tone consistency, CTA clarity
- **Ambiguity Handling** (2 cases): Conflicting signals, low-confidence scenarios

### Evaluation Rubric (Manual Scoring)

**Relevance Score (0-5):**
- 5: Perfect response, all criteria met, highly relevant
- 4: Good response, minor gaps
- 3: Acceptable, some missing elements
- 2: Poor, significant gaps
- 1: Mostly irrelevant
- 0: Complete failure or invalid output

### Output Format

**Results Table UI:**
| Case Name | Model | Accuracy | Relevance | Latency (ms) | Tokens | Cost | Failure Tags |
|-----------|-------|----------|-----------|--------------|--------|------|--------------|
| Enterprise Lead | grok-beta | ✓ Pass | 5 | 1240 | 450 | $0.012 | — |
| Ambiguous Title | grok-vision-beta | ✓ Pass | 3 | 980 | 380 | $0.009 | low_specificity |

**Recommendations Section:**
```
Based on 12 test cases across 2 models:

1. **grok-beta** performs better on qualification (avg relevance 4.2 vs 3.8) 
   but slower (avg 1150ms vs 920ms). Recommend for qualify/score steps.

2. **grok-vision-beta** faster for outreach but occasionally generic. 
   Improve prompt with 2-3 concrete personalization examples.

3. **Top failure pattern:** Missing context (5 occurrences). 
   Add explicit "If information is missing, state it clearly" instruction.
```

---

## UI/UX Requirements

### Global UX Standards

- Mobile-first responsive design
- Loading states (skeleton loaders), empty states ("No leads yet"), error states (toast + inline message)
- Toast notifications for success/error actions
- Clear visual hierarchy: Card > Table > Badge structure
- Max 2-3 primary actions per screen
- Accessible forms: labels, keyboard navigation, dialog focus traps

### Pages & Components

#### A) Leads Dashboard (`/leads`)

**Components:**
- `LeadsTable` (shadcn Table)
  - Columns: Name, Company, Title, Stage (Badge), Score, Last Updated
  - Row actions: "View Detail", "Run AI Chain"
- `SearchBar` (shadcn Input with search icon)
  - Filter by name/company/title (client-side or simple server filter)
- `AddLeadDialog` (shadcn Dialog + Form)
  - Fields: Full Name*, Email*, Company*, Title, LinkedIn URL, Source (Select)
  - Validation with Zod, show field errors inline

**Primary Actions:**
- "Add Lead" button (opens dialog)
- Per-row "Run Qualification" (triggers AI chain)

**Empty State:**
- "No leads yet. Add your first lead to get started."

#### B) Lead Detail (`/leads/[id]`)

**Layout:**
- Header: Lead identity card (name, company, title, email)
- Stage selector (shadcn Select with pipeline stages)
- Score badge (large, color-coded: green >70, yellow 40-70, red <40)

**Tabs (shadcn Tabs):**
1. **Overview:** Editable lead fields, notes textarea
2. **AI Outputs:** 
   - Qualification card (summary, fit signals, risks)
   - Score card (score + breakdown table)
   - Outreach card (subject + body with copy button)
3. **Activity Timeline:** Reverse chronological list of activities
   - Icons + timestamps + event description
   - Expand to show payload details

**Degraded Mode Banner:**
- If circuit breaker open or fallback used, show yellow banner: "AI unavailable, using fallback templates"

#### C) Evaluation Page (`/eval`)

**Sections:**
- Dataset list (table showing 10-12 test cases with category tags)
- "Run Evaluation" button
  - Multi-select for models (checkboxes: grok-beta, grok-vision-beta)
  - "Start Evaluation" triggers batch run
- Results table (after eval runs):
  - Rows: test cases
  - Columns: Case, Model, Accuracy, Relevance, Latency, Tokens, Cost, Failure Tags
  - Sortable by relevance/latency
- Recommendations card (summary text with 2-3 bullet points)

#### D) Settings (`/settings`)

**Minimal Config UI:**
- Active pipeline stages (ordered list, simple text inputs)
- Scoring rubric weights (form with sliders or number inputs)
- "Save Config" button (updates env or config file, triggers activity log)

---

## Production Engineering Patterns

### 1. Validation (Zod Schemas)

- All AI outputs validated against strict Zod schemas
- On parse failure: attempt single "repair" by asking Grok to fix JSON
- If repair fails: log failure activity, return graceful fallback

### 2. Retries with Exponential Backoff

- Transient errors (429, 503, timeout): retry up to 3 times
- Backoff: 1s, 2s, 4s
- Permanent errors (400, 401): fail immediately, no retry

### 3. Circuit Breaker

- **States:** Closed (normal), Open (failing), Half-Open (testing recovery)
- **Logic:**
  - After 5 consecutive failures: Open (reject all requests for 60s)
  - After 60s: Half-Open (allow 1 probe request)
  - If probe succeeds: Close (resume normal)
  - If probe fails: Open again (another 60s timeout)

### 4. Rate Limiting

- **Per-user:** Token bucket (10 requests/min per user)
- **Global:** 100 requests/min across all users
- Return 429 with `Retry-After` header when exceeded

### 5. Graceful Degradation

- If Grok API unavailable (breaker open, network down):
  - Qualification: Return templated "Needs manual review" output
  - Score: Return neutral 50 with "Auto-scoring unavailable"
  - Outreach: Return generic template with lead name/company substitution
- Mark activity as `status: 'degraded'` for audit trail

---

## Implementation Milestones

### Milestone 0: Foundation (30 min)

**Tasks:**
- Next.js project with App Router + TypeScript
- Supabase project creation + env vars in `.env.local`
- Auth pages (login/signup with Supabase Auth)
- Protected route middleware
- Base layout with nav (Leads, Eval, Settings links)
- shadcn/ui setup + install core components (Button, Card, Input, Label)

**Acceptance:**
- User can sign up, log in, see protected dashboard shell
- Nav links render (pages can be empty placeholders)

### Milestone 1: Data Layer (20 min)

**Tasks:**
- Create `leads`, `activities`, `eval_cases`, `eval_results` tables with RLS
- Generate TypeScript types from Supabase schema
- Seed 3-5 demo leads + 2-3 eval test cases

**Acceptance:**
- Tables visible in Supabase dashboard
- RLS policies tested (can only see own data)
- Seed data appears in database

### Milestone 2: Leads CRUD + UI (40 min)

**Tasks:**
- Leads dashboard page with table + search bar
- Add Lead dialog with form validation (Zod)
- Lead detail page shell with tabs (Overview, AI Outputs, Activity)
- Basic CRUD operations via Server Actions

**Acceptance:**
- Can create, view, edit leads
- Search filters table by name/company
- Lead detail page shows lead info

### Milestone 3: Grok Client Wrapper (45 min)

**Tasks:**
- `/src/lib/grok/client.ts` with API client class
- Retry logic with exponential backoff
- Circuit breaker implementation (simple in-memory state)
- Rate limiter (token bucket, in-memory)
- Structured error classification
- Token counting + cost estimation helper

**Acceptance:**
- Can call Grok API with retries
- Circuit breaker opens after repeated failures (test with invalid API key)
- Rate limiter returns 429 after threshold

### Milestone 4: AI Chain Implementation (60 min)

**Tasks:**
- Prompt templates for Qualify, Score, Outreach
- Zod schemas for each step's output
- Server Action: `runLeadQualification(leadId)` that chains all 3 steps
- Validation with single repair attempt
- Persist outputs to `activities` table
- Update lead's `score`, `stage`, `last_qualified_at`

**Acceptance:**
- End-to-end chain runs successfully on demo lead
- Structured outputs stored in activities
- AI Outputs tab shows all 3 results
- Fallback works if Grok unavailable (degraded mode)

### Milestone 5: Pipeline & Activity Timeline (30 min)

**Tasks:**
- Stage selector on lead detail page (updates `stage` field)
- Activity timeline component (queries `activities` table)
- Stage change creates activity log entry
- UI polish: icons, timestamps, expandable payloads

**Acceptance:**
- Can change lead stage via dropdown
- Activity timeline shows all events in reverse chrono
- Stage changes logged with before/after diff

### Milestone 6: Model Evaluation (45 min)

**Tasks:**
- Eval page UI: dataset table + model selector + run button
- Server Action: `runEvaluation(modelVariants[])` 
  - For each case × model: call Grok, validate, score, store in `eval_results`
- Metrics calculation: accuracy (schema validity), relevance (manual or heuristic), latency, tokens
- Failure tagging logic (basic heuristics)
- Results table with sorting
- Recommendations summary (hardcoded template with dynamic stats)

**Acceptance:**
- Can run eval across 2 models
- Results table populates with metrics
- Recommendations section shows actionable insights

### Milestone 7: Docker + Docs + Polish (30 min)

**Tasks:**
- `Dockerfile` for Next.js app (multi-stage build)
- `docker-compose.yml` (app + optional Supabase local if desired)
- `README.md` with setup instructions
- `ARCHITECTURE.md` with diagrams + decisions
- `TRADEOFFS.md` with design rationale
- Troubleshooting guide in README
- Final smoke test: full happy path + circuit breaker failure scenario

**Acceptance:**
- `docker-compose up` starts app successfully
- README instructions work from scratch
- All docs are clear and concise

---

## Video Demo Script (4-5 Minutes)

### Segment 1: Problem & Overview (0:00-0:45)

**Talking Points:**
- "Enterprise sales teams waste hours manually qualifying leads. We built a Grok-powered SDR that automates qualification, scoring, and personalized outreach."
- Quick walkthrough of UI: "Leads dashboard, AI-powered chain, evaluation framework."
- "Built in 4 hours, focusing on production-ready patterns, not just toy features."

**Screen Recording:**
- Pan through leads dashboard, lead detail page, eval page

### Segment 2: Feature Demo (0:45-2:00)

**Actions:**
1. Create a new lead (fill form, submit)
2. Click "Run Qualification" (show loading state)
3. View results:
   - Qualification tab: fit signals, risk flags
   - Score tab: 78/100 with breakdown
   - Outreach tab: personalized email with copy button
4. Change stage to "Outreach" (show activity log update)
5. Navigate to Eval page, run evaluation (show metrics table)

**Narration:**
- "Here's the AI chain in action: qualify → score → personalized outreach. All in ~3 seconds."
- "Notice the structured reasoning: fit signals, numerical score with factor breakdown, tailored email."
- "Activity log captures everything for audit trail."

### Segment 3: Technical Deep-Dive (2:00-3:30)

**Show Code/Architecture:**
- Open `lib/grok/client.ts`: "Retry logic with exponential backoff, circuit breaker to prevent cascade failures."
- Open `lib/validators/`: "Zod schemas validate every AI response. If invalid, single repair attempt, then graceful fallback."
- Show `.env.local`: "Cost controls: max tokens per step, short prompts, artifact reuse."
- Show `activities` table in Supabase: "Append-only audit log with latency, token count, cost tracking."

**Talking Points:**
- "Circuit breaker: after 5 failures, we open for 60 seconds. Half-open probe tests recovery."
- "Rate limiting: token bucket per user + global cap. Returns 429 with Retry-After header."
- "Graceful degradation: if Grok is down, fallback to templates. Mark activity as 'degraded' for visibility."

### Segment 4: Trade-offs & Evaluation (3:30-4:00)

**Show Eval Page:**
- "We tested 12 cases across 2 Grok variants. Grok-beta better for qualification (4.2 avg relevance), but slower."
- "Recommendations: use grok-beta for qualify/score, faster variant for outreach."
- "Top failure pattern: missing context. Prompt iteration: add explicit instruction to state unknowns."

**Closing:**
- "Production-ready patterns: validation, retries, circuit breaking, rate limiting, evaluation."
- "This isn't a toy—it's a foundation for real-world deployment."

---

## Acceptance Criteria (Rubric-Aligned)

### 1. Technical Implementation
- ✅ Clear module separation (lib, components, app routes)
- ✅ RLS on all tables, server-side Supabase clients only
- ✅ Typed with Zod, no `any` types in core logic
- ✅ Server Actions for mutations, RSC for data fetching

### 2. Grok Integration Depth
- ✅ Multi-step chain (3 steps with context passing)
- ✅ Cost controls: max tokens, short prompts, artifact reuse
- ✅ Resilience: retries + circuit breaker + rate limiting + graceful degradation

### 3. User Experience
- ✅ Clean UI with shadcn primitives, responsive design
- ✅ Loading/empty/error states everywhere
- ✅ Intuitive demo flow (create → qualify → view → evaluate)

### 4. Feature Completeness
- ✅ Core SDR flow works end-to-end without manual intervention
- ✅ Pipeline progression and activity logging functional

### 5. Model Evaluation
- ✅ 10-12 test cases across 2 models with 4 metrics
- ✅ Failure tagging + recommendations section

### 6. Documentation & Deployment
- ✅ README with setup instructions + troubleshooting
- ✅ ARCHITECTURE.md + TRADEOFFS.md
- ✅ Dockerfile + docker-compose.yml works out of box

### 7. Video Demo
- ✅ 4-5 minute Loom with feature demo + technical explanations

---

## Trade-offs & Decisions Log

### Why Sequential Chaining (Not Parallel)?

**Decision:** Qualify → Score → Outreach runs sequentially, each step waits for prior.

**Trade-off:**
- **Pro:** Context coherence (score uses qualify output, outreach uses both)
- **Pro:** Simpler error handling (halt chain on any failure)
- **Con:** Slower total latency (~3-4s vs ~1-2s parallel)

**Rationale:** For SDR use case, context quality > speed. If latency critical, could parallelize qualify+score (both use same input), then outreach.

### Why In-Memory Circuit Breaker (Not Redis)?

**Decision:** Circuit breaker state stored in module-level variable (single Node process).

**Trade-off:**
- **Pro:** Zero infrastructure dependencies, demo-ready
- **Con:** State lost on restart, doesn't work across multiple instances

**Rationale:** 4-hour demo constraint. For production, use Redis or database-backed state.

### Why Zod Repair Attempt (Not Immediate Fallback)?

**Decision:** On invalid JSON, ask Grok once to fix it before falling back.

**Trade-off:**
- **Pro:** Recovers from minor JSON syntax errors (common with LLMs)
- **Con:** Adds latency (~1s extra) and token cost

**Rationale:** Improves success rate significantly (estimated ~70% of failures are fixable). Single attempt keeps cost bounded.

### Why 2 Model Variants (Not 3+)?

**Decision:** Evaluate across 2 Grok models, not 3+.

**Trade-off:**
- **Pro:** Faster eval runs, less API cost
- **Con:** Less comprehensive model comparison

**Rationale:** 4-hour constraint. 2 models sufficient to demonstrate evaluation methodology and derive actionable recommendations.

### Why No Advanced Search?

**Decision:** Simple text filter on name/company/title, no full-text search or faceted filters.

**Trade-off:**
- **Pro:** Minimal implementation time, no Postgres extensions needed
- **Con:** Limited search capability for large lead lists

**Rationale:** Demo dataset will be <20 leads. Advanced search is scope creep for 4-hour timeline.

### Why Email Only (No LinkedIn DM)?

**Decision:** Generate only email outreach, skip LinkedIn automation.

**Trade-off:**
- **Pro:** Single prompt template, simpler validation
- **Con:** Less feature breadth for demo

**Rationale:** LinkedIn DM requires different tone/format, separate API integration (if real), and limited demo value vs time cost.

---

## Scaling Considerations (Out of Scope for 4hr, Documented for Discussion)

### If Scaling to Production:

1. **Async Job Queue:** Move AI chain to background jobs (Bull, Inngest) for bulk processing
2. **Redis Circuit Breaker:** Shared state across multiple app instances
3. **Postgres Full-Text Search:** Enable `pg_trgm` extension for fuzzy search
4. **Rate Limiting:** Move to Upstash Rate Limit or API Gateway
5. **Caching:** Add Redis cache for qualify/score outputs (keyed by lead hash)
6. **Monitoring:** Add Sentry, DataDog, or PostHog for observability
7. **Cost Dashboard:** Real-time Grok API spend tracking + alerts
8. **Multi-Model Router:** Dynamic model selection based on task type (fast for simple, reasoning for complex)

---

**Document Version:** 1.0  
**Last Updated:** Feb 13, 2026  
**Total Word Count:** ~2,950 words  
**Estimated Read Time:** 10 minutes
