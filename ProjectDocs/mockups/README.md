# Mockups Index

This folder contains V0-generated UI mockups for the Grok SDR System.

## Files

1. **01-leads-dashboard.png** — Leads Dashboard (`/leads`)
   - Searchable, filterable table of all leads
   - Stage badges, score display, AI status indicators
   - Row-level actions (View, Qualify, Outreach)
   - Add Lead dialog trigger

2. **02-lead-detail.png** — Lead Detail Page (`/leads/[id]`)
   - Header with stage selector and score badge
   - Tabs: Overview, AI Outputs, Activity
   - Full AI chain results with metadata
   - Meeting coordination mock

3. **03-settings.png** — Settings Page (`/settings`)
   - Pipeline stages editor (drag-to-reorder)
   - Config version management
   - Token limit sliders

4. **04-evaluation.png** — Model Evaluation Dashboard (`/eval`)
   - Model selector (multi-select checkboxes)
   - Summary metrics (pass rate, avg relevance, latency)
   - Results table (case × model comparison)
   - Recommendations section

5. **05-evaluation-detail.png** — Evaluation Detail View
   - Case-by-case results breakdown
   - Failure tags and metrics
   - Sortable table with tokens/cost data

6. **06-settings-rubric.png** — Settings - Scoring Rubric
   - JSON editor for scoring configuration
   - Validation and reset controls
   - Response repair toggle

## Usage

These mockups serve as the visual specification for implementation. Refer to `/ProjectDocs/UI-Guide.md` for detailed component specifications, interaction patterns, and responsive behavior.

## Design System

- **Framework:** Next.js 15+ with App Router
- **UI Library:** shadcn/ui (Radix UI primitives)
- **Styling:** Tailwind CSS
- **Icons:** lucide-react
- **Toasts:** sonner

## Key Design Principles

1. **Operational Transparency** — Resilience mechanisms visible (circuit breakers, degraded mode)
2. **Data-Driven** — AI metadata (tokens, latency, cost) surfaced throughout
3. **Enterprise Polish** — Clean, professional, consistent design language
4. **Mobile-First Responsive** — All views work on tablets and mobile devices
