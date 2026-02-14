# Milestone 4: AI Chain Implementation

**Date Started:** Feb 13, 2026  
**Status:** Complete

---

## Task Objective

Implement the 3-step AI chain (Qualify → Score → Outreach) as a Server Action, persist outputs to the activities table, display results in the lead detail UI, and support graceful degradation when Grok is unavailable.

---

## Current State

- ✅ Grok client wrapper with resilience patterns (Milestone 3)
- ✅ Leads CRUD + UI (Milestone 2)
- ❌ No prompt templates
- ❌ No AI chain execution
- ❌ AI Outputs tab was placeholder

---

## Future State

- ✅ Prompt templates for Qualify, Score, Outreach
- ✅ Server Action chains all 3 steps with context passing
- ✅ Outputs validated with Zod + single repair attempt
- ✅ Activities logged per step (model, latency, tokens, cost)
- ✅ Lead score/stage auto-updated after chain
- ✅ AI Outputs tab shows qualification, score breakdown, outreach email
- ✅ Overview tab shows qualification summary with fit signals / risk flags
- ✅ "Run Grok Chain" and "Generate Outreach" buttons in lead header
- ✅ Degraded mode banner when fallbacks used

---

## Implementation Checklist

### Prompt Templates
- [x] `src/lib/grok/prompts.ts`
  - [x] `buildQualifyMessages()` — SDR analyst prompt with product context
  - [x] `buildScoreMessages()` — Scoring with 5-factor rubric (25/25/20/15/15 weights)
  - [x] `buildOutreachMessages()` — Email copywriting with personalization

### Server Actions
- [x] `src/app/(dashboard)/leads/[id]/actions.ts`
  - [x] `runLeadQualification(leadId, model?)` — Full 3-step chain
    - [x] Auth check
    - [x] Fetch lead
    - [x] Step 1: Qualify → validate → log activity
    - [x] Step 2: Score (with qualify context) → validate → log activity
    - [x] Step 3: Outreach (with qualify + score context) → validate → log activity
    - [x] Update lead: score, last_qualified_at, auto-progress stage (new → qualified)
    - [x] Fallback on any step failure (degraded mode)
    - [x] Log degraded_mode activity if any step used fallback
    - [x] Revalidate paths
  - [x] `generateOutreach(leadId, model?)` — Standalone outreach generation
    - [x] Reuses latest qualify/score activities for context

### UI Components
- [x] `src/components/leads/ai-outputs.tsx` — AI Outputs tab content
  - [x] QualificationCard (summary, fit signals, risk flags, missing info, next step)
  - [x] ScoreCard (score badge, confidence, rationale, breakdown table)
  - [x] OutreachCard (subject + body with copy buttons, personalization, CTA variants)
  - [x] ActivityMeta (model, latency, tokens, fallback badge)
  - [x] Empty state ("No AI Outputs Yet")
  - [x] Degraded mode yellow banner

### Updated Components
- [x] `lead-header.tsx` — Added "Run Grok Chain" and "Generate Outreach" buttons
  - [x] Loading states with spinner
  - [x] Toast feedback (success/warning for degraded/error)
- [x] `lead-tabs.tsx` — Accepts activities prop, passes to AI Outputs tab
  - [x] Badge count on AI Outputs tab
  - [x] Filters AI activities for display
- [x] `lead-overview.tsx` — Shows qualification summary from latest activity
  - [x] Fit signals (green badges), risk flags (red badges)
  - [x] Graceful empty state when no qualification exists
- [x] `leads/[id]/page.tsx` — Fetches activities alongside lead data

---

## Architecture: Chain Execution Flow

```
runLeadQualification(leadId)
  │
  ├─ Auth check + fetch lead
  │
  ├─ Step 1: Qualify
  │   ├─ grokChatStructured(qualifyMessages, qualificationSchema)
  │   ├─ On fail → QUALIFICATION_FALLBACK
  │   └─ Log activity (grok_qualify)
  │
  ├─ Step 2: Score (receives qualify output)
  │   ├─ grokChatStructured(scoreMessages, scoreSchema)
  │   ├─ On fail → SCORE_FALLBACK
  │   └─ Log activity (grok_score)
  │
  ├─ Step 3: Outreach (receives qualify + score output)
  │   ├─ grokChatStructured(outreachMessages, outreachSchema)
  │   ├─ On fail → getOutreachFallback(name, company)
  │   └─ Log activity (grok_outreach)
  │
  ├─ Update lead (score, last_qualified_at, stage: new→qualified)
  │
  └─ Revalidate /leads and /leads/[id]
```

---

## Acceptance Criteria

- [x] End-to-end chain runs successfully on a lead
- [x] Structured outputs stored in activities table
- [x] AI Outputs tab shows all 3 results
- [x] Overview tab shows qualification summary
- [x] Lead score and stage auto-updated
- [x] Fallback works if Grok unavailable (degraded mode banner)
- [x] Build passes with 0 TypeScript errors

---

## Next Milestone

**Milestone 5: Pipeline & Activity Timeline (30 min)**
- Stage selector with activity logging
- Activity timeline component
- Icons, timestamps, expandable payloads
