# Milestone 5: Pipeline & Activity Timeline

**Date Started:** Feb 13, 2026  
**Status:** Complete

---

## Task Objective

Add stage change activity logging and a full activity timeline component showing all lead interactions in reverse chronological order with icons, timestamps, and expandable JSON payloads.

---

## Current State

- ✅ AI chain logs activities (grok_qualify, grok_score, grok_outreach, degraded_mode)
- ✅ Stage selector exists in lead header
- ❌ Stage changes not logged as activities
- ❌ Activity tab is a placeholder

---

## Future State

- ✅ Stage changes logged with before/after diff via server action
- ✅ Activity timeline shows all events in reverse chrono
- ✅ Each activity type has distinct icon and color
- ✅ Human-readable summaries for each activity type
- ✅ Expandable JSON payload for full details
- ✅ Model/latency/tokens/cost metadata inline
- ✅ Badge counts on Activity tab

---

## Implementation Checklist

### Server Action
- [x] `changeLeadStage(leadId, newStage)` in actions.ts
  - [x] Fetches previous stage for diff
  - [x] Updates lead stage
  - [x] Logs `stage_changed` activity with `{previous_stage, new_stage}` payload
  - [x] Revalidates paths

### ActivityTimeline Component
- [x] `src/components/leads/activity-timeline.tsx`
  - [x] Vertical timeline layout with icon circles
  - [x] Activity type config (icon, label, color) for all 7 activity types
  - [x] Status badges (success=green, failed=red, degraded=yellow)
  - [x] Relative timestamps ("5 minutes ago")
  - [x] Human-readable summaries per activity type
  - [x] Model/latency/tokens/cost metadata row
  - [x] Expandable JSON payload with syntax formatting
  - [x] Empty state with icon

### Updated Components
- [x] `lead-header.tsx` — Stage changes now go through server action (logged)
  - [x] Removed direct Supabase client (no longer needed)
- [x] `lead-tabs.tsx` — Activity tab wired to real timeline
  - [x] Badge count on Activity tab
  - [x] Removed placeholder

---

## Activity Types & Icons

| Type | Icon | Color | Summary Example |
|------|------|-------|-----------------|
| lead_created | UserPlus | Blue | "Lead was added to the pipeline" |
| stage_changed | ArrowRightLeft | Purple | "Stage changed from New to Qualified" |
| grok_qualify | Brain | Blue | Truncated qualification summary |
| grok_score | BarChart3 | Purple | "Lead scored 72/100 (85% confidence)" |
| grok_outreach | Mail | Orange | "Outreach email generated: Subject line" |
| eval_run | FlaskConical | Green | "Evaluation run completed" |
| degraded_mode | AlertTriangle | Yellow | "AI steps used fallback templates" |

---

## Acceptance Criteria

- [x] Can change lead stage via dropdown
- [x] Activity timeline shows all events in reverse chrono
- [x] Stage changes logged with before/after diff
- [x] Build passes with 0 TypeScript errors
