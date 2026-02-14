# Milestone 1: Data Layer

**Date Started:** Feb 13, 2026  
**Estimated Time:** 20 minutes  
**Status:** In Progress

---

## Task Objective

Create the database schema for the Grok SDR System with RLS policies and seed demo data.

---

## Current State

- ✅ Supabase client configured
- ❌ No database tables
- ❌ No RLS policies
- ❌ No TypeScript types generated
- ❌ No seed data

---

## Future State

- ✅ 4 tables created with proper schema
- ✅ RLS policies enabled and configured
- ✅ TypeScript types generated from schema
- ✅ Demo data seeded (3-5 leads, 2-3 eval cases)

---

## Implementation Checklist

### Step 1: Create Database Schema (~10 min)
- [ ] Create `leads` table
- [ ] Create `activities` table  
- [ ] Create `eval_cases` table
- [ ] Create `eval_results` table
- [ ] Add indexes for performance
- [ ] Enable RLS on all tables

### Step 2: Set Up RLS Policies (~5 min)
- [ ] Policy: Users can only access their own data
- [ ] Policy: `owner_id = auth.uid()` for SELECT, INSERT, UPDATE, DELETE
- [ ] Test policies work correctly

### Step 3: Generate TypeScript Types (~2 min)
- [ ] Generate types from Supabase schema
- [ ] Save to `/src/types/database.ts`
- [ ] Verify types are correct

### Step 4: Seed Demo Data (~3 min)
- [ ] Seed 3-5 demo leads
- [ ] Seed 2-3 evaluation test cases
- [ ] Verify data is accessible

---

## Database Schema

### Table 1: `leads`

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
  source TEXT,
  
  stage TEXT NOT NULL DEFAULT 'new',
  score INTEGER,
  last_qualified_at TIMESTAMPTZ,
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_leads_owner_stage ON leads(owner_id, stage);
CREATE INDEX idx_leads_owner_updated ON leads(owner_id, updated_at DESC);

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own leads"
  ON leads FOR ALL
  USING (auth.uid() = owner_id);
```

### Table 2: `activities`

Append-only audit log of all lead interactions and AI operations.

```sql
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  
  type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL,
  
  model TEXT,
  latency_ms INTEGER,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_est_usd NUMERIC(10, 6),
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activities_lead ON activities(lead_id, created_at DESC);
CREATE INDEX idx_activities_owner_type ON activities(owner_id, type);

ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own activities"
  ON activities FOR ALL
  USING (auth.uid() = owner_id);
```

### Table 3: `eval_cases`

Test dataset for model evaluation.

```sql
CREATE TABLE eval_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  input JSONB NOT NULL,
  expected JSONB NOT NULL,
  notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE eval_cases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own eval cases"
  ON eval_cases FOR ALL
  USING (auth.uid() = owner_id);
```

### Table 4: `eval_results`

Results from evaluation runs across different models.

```sql
CREATE TABLE eval_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES eval_cases(id) ON DELETE CASCADE,
  
  model TEXT NOT NULL,
  output JSONB NOT NULL,
  scores JSONB NOT NULL,
  
  latency_ms INTEGER,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_est_usd NUMERIC(10, 6),
  
  failure_tags TEXT[],
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_eval_results_case_model ON eval_results(case_id, model);

ALTER TABLE eval_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own eval results"
  ON eval_results FOR ALL
  USING (auth.uid() = owner_id);
```

---

## RLS Policy Strategy

All tables follow the same pattern:
- Enable RLS: `ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`
- Policy: `CREATE POLICY "Users can manage their own <table>" ON <table> FOR ALL USING (auth.uid() = owner_id);`

This ensures:
- Users can only see/modify their own data
- No cross-user data leakage
- Automatic enforcement at database level

---

## Seed Data

### Demo Leads (3 examples)

```sql
INSERT INTO leads (owner_id, full_name, email, company, title, source, stage, score) VALUES
  (auth.uid(), 'Sarah Chen', 'sarah.chen@techcorp.com', 'TechCorp', 'VP of Engineering', 'inbound', 'qualified', 87),
  (auth.uid(), 'Marcus Johnson', 'm.johnson@scaleway.com', 'Scaleway', 'Head of Sales', 'outbound', 'outreach', 72),
  (auth.uid(), 'Emily Rodriguez', 'emily.r@novahealth.io', 'NovaHealth', 'Director of Operations', 'inbound', 'new', NULL);
```

### Demo Eval Cases (2 examples)

```sql
INSERT INTO eval_cases (owner_id, name, category, input, expected, notes) VALUES
  (
    auth.uid(),
    'Enterprise SaaS Lead',
    'qualification',
    '{"lead": {"name": "Sarah Chen", "company": "TechCorp", "title": "VP Engineering"}}'::jsonb,
    '{"should_have": ["fit_signals", "risk_flags", "summary"]}'::jsonb,
    'Standard qualification test case'
  ),
  (
    auth.uid(),
    'SMB Cold Outbound',
    'scoring',
    '{"lead": {"name": "Tom Williams", "company": "CloudBase", "title": "Senior Engineer"}}'::jsonb,
    '{"score_range": [40, 70]}'::jsonb,
    'Edge case: technical role but not decision maker'
  );
```

---

## Acceptance Criteria

- [ ] All 4 tables created successfully
- [ ] RLS enabled on all tables
- [ ] Policies allow owner access only
- [ ] Indexes created for performance
- [ ] Can insert demo data
- [ ] Can query data as authenticated user
- [ ] TypeScript types generated

---

## Next Milestone

**Milestone 2: Leads CRUD + UI (40 min)**
- Create leads dashboard with table
- Add Lead dialog with form
- Lead detail page with tabs
- Basic CRUD operations

---

## Status Log

| Time | Status | Notes |
|------|--------|-------|
| 7:00pm | Started | Creating build note and schema SQL |
| 7:05pm | Schema Complete | Created 001_initial_schema.sql with 4 tables + RLS |
| 7:10pm | Types Generated | Created TypeScript database types |
| 7:12pm | Seed Data Ready | Created 002_seed_data.sql with 5 leads + 4 eval cases |
| 7:15pm | Documentation | Created comprehensive supabase/README.md |
| 7:18pm | ✅ Complete | Helper script created, build note updated, committed |
