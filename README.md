# Grok Enterprise SDR System

Note for reviewers: If you’d like to use the demo SDR to quickly explore both high and low-scoring leads, and view the model evaluation results without waiting ~5 minutes for them to generate, please sign in with:
	•	Email: is435@cornell.edu
	•	Password: Aa1592357!Aa

An AI-powered Sales Development Representative (SDR) prototype built with **Next.js 15+**, **Supabase**, **shadcn/ui**, and the **xAI Grok API**. The system qualifies leads, scores opportunities, and generates personalized outreach emails with production-ready resilience patterns.

## Features

- **AI-Powered Lead Qualification** — 3-step chain: Qualify, Score (0-100 with breakdown), Outreach email
- **Pipeline Management** — Drag leads through stages (New, Qualified, Outreach, Meeting, Closed Won/Lost)
- **Activity Timeline** — Append-only audit log of all AI operations, stage changes, and notes
- **Model Evaluation** — Benchmark 2 Grok model variants across 12 test cases with metrics and recommendations
- **Production Resilience** — Zod validation, retries with exponential backoff, circuit breaker, rate limiting, graceful degradation

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15+ App Router, React Server Components, TypeScript |
| UI | Tailwind CSS, shadcn/ui, lucide-react |
| Backend | Supabase Auth, Supabase Postgres with RLS |
| AI | xAI Grok API (grok-3, grok-3-mini) |
| Validation | Zod |
| Deployment | Docker, docker-compose |

---

## Quick Start

### Prerequisites

- **Node.js** 20+ and **npm**
- A **Supabase** project (free tier works)
- An **xAI API key** from [console.x.ai](https://console.x.ai)

### Option 1: Local Development

```bash
# 1. Clone the repo
git clone https://github.com/your-username/xai_assessment.git
cd xai_assessment

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env.local
# Edit .env.local with your Supabase URL, anon key, and xAI API key

# 4. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Option 2: Docker

```bash
# 1. Clone the repo
git clone https://github.com/your-username/xai_assessment.git
cd xai_assessment

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your credentials

# 3. Build and run
docker-compose up --build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

Create a `.env.local` file (never commit this):

```env
# Supabase (public)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# xAI Grok API (server-side only)
XAI_API_KEY=your-xai-api-key
```

| Variable | Required | Exposure | Description |
|----------|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public | Supabase anonymous key |
| `XAI_API_KEY` | Yes | Server only | xAI Grok API key |

---

## Database Setup

The project uses 4 tables in Supabase with Row Level Security (RLS) enabled on all:

- **`leads`** — Core lead/contact data with pipeline stage and score
- **`activities`** — Append-only audit log of all interactions
- **`eval_cases`** — Test dataset for model evaluation
- **`eval_results`** — Results from evaluation runs

Tables should already be set up via Supabase migrations. If starting fresh, run the SQL scripts found in the migration history (accessible via Supabase dashboard > SQL Editor).

---

## Demo Flow

1. **Sign up / Log in** at `/login`
2. **Add a lead** from the Leads dashboard (`/leads`)
3. **Run Grok Chain** on the lead detail page — triggers Qualify, Score, Outreach
4. **View AI Outputs** — structured qualification, scored breakdown, personalized email
5. **Progress the pipeline** — move lead through stages, see activity timeline
6. **Evaluate models** at `/eval` — seed test cases, run evaluation, compare grok-3 vs grok-3-mini

---

## Project Structure

```
/src
├── app/                          # Next.js App Router pages
│   ├── (auth)/                   # Auth pages (login, signup)
│   ├── (dashboard)/              # Protected pages
│   │   ├── leads/                # Leads dashboard + detail
│   │   ├── eval/                 # Evaluation page
│   │   └── settings/             # Settings page
│   └── layout.tsx                # Root layout
├── components/
│   ├── ui/                       # shadcn primitives (auto-generated)
│   ├── leads/                    # Lead table, detail cards, forms
│   └── eval/                     # Evaluation dashboard
├── lib/
│   ├── supabase/                 # Server + browser Supabase clients
│   ├── grok/                     # Grok API client with resilience layers
│   │   ├── client.ts             # Main client (retries, circuit breaker)
│   │   ├── circuit-breaker.ts    # In-memory circuit breaker
│   │   ├── rate-limiter.ts       # Token bucket rate limiter
│   │   ├── retry.ts              # Exponential backoff
│   │   ├── prompts.ts            # AI chain prompt templates
│   │   └── types.ts              # Grok types and constants
│   ├── validators/               # Zod schemas
│   └── eval/                     # Evaluation scoring + test cases
├── types/                        # Shared TypeScript types
└── middleware.ts                 # Auth middleware
```

---

## Resilience Patterns

### 1. Validation (Zod)
Every AI response is validated against strict Zod schemas. On failure, a single "repair" prompt asks Grok to fix the JSON. If repair fails, a typed fallback is used.

### 2. Retries with Exponential Backoff
Transient errors (429, 503, timeouts) trigger up to 3 retries with 1s, 2s, 4s backoff. Permanent errors (400, 401) fail immediately.

### 3. Circuit Breaker
After 5 consecutive failures, the circuit opens for 60 seconds (rejects all requests). A half-open probe tests recovery before resuming.

### 4. Rate Limiting
Token bucket algorithm: 10 requests/min per user, 100 requests/min global. Returns 429 with `Retry-After` header.

### 5. Graceful Degradation
If Grok is unavailable, the system returns templated fallbacks (neutral 50/100 score, generic outreach, "manual review" qualification). All degraded responses are marked in the activity log.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

---

## Troubleshooting

### Lead score shows 50 (fallback)
The scoring step failed and used the default neutral score. Common causes:
- **Truncated JSON:** Token limit was too low for the response. Increase `MAX_TOKENS.score` in `src/lib/grok/types.ts`.
- **Markdown wrapping:** Grok returned JSON inside ` ```json ``` ` fences. The client auto-strips these, but restart the dev server if you made recent code changes.
- **Fix:** Re-run the Grok chain on the lead. Check terminal for `[grok-client]` error logs.

### "AI outputs used fallback templates"
The Grok API returned invalid JSON or was temporarily unavailable. Check your terminal for `[grok-client]` logs showing the raw response. Common causes:
- Grok wrapping JSON in markdown code fences (auto-stripped in latest version)
- Transient API errors (retry by running the chain again)
- Rate limiting from the xAI API

### "Circuit breaker is open"
Too many consecutive Grok API failures. Wait 60 seconds for the circuit to half-open, or restart the dev server to reset in-memory state.

### "Email logins are disabled"
Email auth provider is toggled off in Supabase. Go to Supabase Dashboard → Authentication → Sign In / Providers → Email → toggle ON. To disable email verification, go to Authentication → Settings and turn off "Confirm email."

### Docker: environment variables not found
Docker Compose reads variable substitutions from `.env`, not `.env.local`. Use the `--env-file` flag:
```bash
docker-compose --env-file .env.local up --build
```

### Docker: build fails on /signup prerender
The auth pages need environment variables at build time. Ensure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are passed via `--env-file .env.local`.

### Build fails with font errors
If running in a sandboxed environment without internet access, Google Fonts may fail to download. This is a build-time network issue, not a code problem. Ensure network access during `npm run build`.

### Supabase RLS errors
If you see "new row violates row-level security policy", ensure you're logged in and the `owner_id` matches your auth user ID.

### Evaluation takes too long
The eval pipeline runs ~36 sequential API calls (12 cases × 2 models × 1-3 calls each). Expected time: 3-5 minutes. For demos, run the evaluation once beforehand and show cached results.

---

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture, data flow, module design
- [TRADEOFFS.md](./TRADEOFFS.md) — Design decisions and rationale
- [ProjectDocs/contexts/projectContext.md](./ProjectDocs/contexts/projectContext.md) — Full project specification

---

## License

This project is a technical assessment demo. Not intended for production use.
