# Milestone 6: Model Evaluation

**Date Started:** Feb 13, 2026  
**Status:** Complete

---

## Task Objective

Build a model evaluation framework with 12 test cases across 4 categories, runnable against 2 Grok model variants, producing metrics (accuracy, relevance, latency, tokens, cost), failure tags, and actionable recommendations.

---

## Implementation Checklist

### Test Cases Dataset
- [x] `src/lib/eval/test-cases.ts` — 12 default test cases
  - [x] Normal Qualification (4): Enterprise SaaS Lead, Mid-Market CTO, Growth-Stage CEO, Enterprise VP Engineering
  - [x] Edge Cases (3): Missing Title, Ambiguous Company, Personal Email
  - [x] Outreach Quality (3): High-Intent Inbound, Cold Outbound SMB, Referral with Context
  - [x] Ambiguity Handling (2): Conflicting Signals, Low-Confidence Scenario
  - [x] Each case has: input (lead data), expected (task, required_concepts, quality_criteria)

### Scoring & Failure Tagging
- [x] `src/lib/eval/scoring.ts`
  - [x] Accuracy: schema validation pass/fail
  - [x] Relevance: heuristic 0-5 from concept coverage + quality criteria
  - [x] Failure tags: schema_invalid, low_specificity, missing_context, wrong_tone, low_confidence, score_out_of_range, hallucination
  - [x] `aggregateMetrics()` — per-model stats
  - [x] `generateRecommendations()` — dynamic recommendations from aggregated data

### Server Actions
- [x] `src/app/(dashboard)/eval/actions.ts`
  - [x] `seedTestCases()` — populates eval_cases table from defaults
  - [x] `runEvaluation(models[])` — for each case × model, runs appropriate chain step, validates, scores, stores
  - [x] Clears previous results before re-running
  - [x] Supports qualification, scoring, and outreach task types

### Eval Page UI
- [x] `src/app/(dashboard)/eval/page.tsx` — Server component fetching cases + results
- [x] `src/components/eval/eval-dashboard.tsx` — Full dashboard
  - [x] Seed test cases button
  - [x] Model selector (toggle buttons for grok-3-mini, grok-3)
  - [x] "Run Evaluation" button with loading state
  - [x] Test dataset table (shown before evaluation)
  - [x] Model summary cards (avg relevance, schema pass rate, latency, cost, tokens, top failures)
  - [x] Results table with sortable columns (relevance, latency, cost)
  - [x] Schema pass/fail icons (checkmark/X)
  - [x] Failure tag badges
  - [x] Recommendations card with dynamic insights
  - [x] Empty state

---

## Acceptance Criteria

- [x] Can seed 12 test cases
- [x] Can run eval across 2 models
- [x] Results table populates with metrics
- [x] Recommendations section shows actionable insights
- [x] Build passes with 0 TypeScript errors
