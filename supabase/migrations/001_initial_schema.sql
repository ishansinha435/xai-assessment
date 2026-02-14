-- Grok SDR System - Initial Schema
-- Migration: 001_initial_schema
-- Date: 2026-02-13

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABLE: leads
-- Purpose: Core lead/contact information
-- ============================================================================

CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Contact Information
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT NOT NULL,
  title TEXT,
  linkedin_url TEXT,
  source TEXT, -- 'inbound', 'outbound', 'referral'
  
  -- Pipeline & Scoring
  stage TEXT NOT NULL DEFAULT 'new', -- 'new', 'qualified', 'outreach', 'meeting', 'closed_won', 'closed_lost'
  score INTEGER CHECK (score >= 0 AND score <= 100),
  last_qualified_at TIMESTAMPTZ,
  notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_leads_owner_stage ON leads(owner_id, stage);
CREATE INDEX IF NOT EXISTS idx_leads_owner_updated ON leads(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(owner_id, email);

-- Enable Row Level Security
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own leads
CREATE POLICY "Users can manage their own leads"
  ON leads FOR ALL
  USING (auth.uid() = owner_id);

-- ============================================================================
-- TABLE: activities
-- Purpose: Append-only audit log of all lead interactions and AI operations
-- ============================================================================

CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  
  -- Activity Details
  type TEXT NOT NULL, -- 'lead_created', 'stage_changed', 'grok_qualify', 'grok_score', 'grok_outreach', 'eval_run', 'degraded_mode'
  payload JSONB NOT NULL DEFAULT '{}'::jsonb, -- Structured output, diffs, metadata
  status TEXT NOT NULL, -- 'success', 'failed', 'degraded'
  
  -- AI Metadata
  model TEXT, -- Grok model variant used
  latency_ms INTEGER,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_est_usd NUMERIC(10, 6),
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_activities_lead ON activities(lead_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activities_owner_type ON activities(owner_id, type);
CREATE INDEX IF NOT EXISTS idx_activities_created ON activities(created_at DESC);

-- Enable Row Level Security
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own activities
CREATE POLICY "Users can manage their own activities"
  ON activities FOR ALL
  USING (auth.uid() = owner_id);

-- ============================================================================
-- TABLE: eval_cases
-- Purpose: Test dataset for model evaluation
-- ============================================================================

CREATE TABLE IF NOT EXISTS eval_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Test Case Details
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- 'qualification', 'outreach', 'edge_case', 'ambiguity'
  input JSONB NOT NULL, -- Lead data + context for the test
  expected JSONB NOT NULL, -- Expected output or rubric
  notes TEXT,
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for querying by category
CREATE INDEX IF NOT EXISTS idx_eval_cases_owner_category ON eval_cases(owner_id, category);

-- Enable Row Level Security
ALTER TABLE eval_cases ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own eval cases
CREATE POLICY "Users can manage their own eval cases"
  ON eval_cases FOR ALL
  USING (auth.uid() = owner_id);

-- ============================================================================
-- TABLE: eval_results
-- Purpose: Results from evaluation runs across different models
-- ============================================================================

CREATE TABLE IF NOT EXISTS eval_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  case_id UUID NOT NULL REFERENCES eval_cases(id) ON DELETE CASCADE,
  
  -- Result Details
  model TEXT NOT NULL, -- Grok model variant
  output JSONB NOT NULL, -- Full AI output
  scores JSONB NOT NULL, -- { accuracy: 1.0, relevance: 4, ... }
  
  -- AI Metadata
  latency_ms INTEGER,
  tokens_in INTEGER,
  tokens_out INTEGER,
  cost_est_usd NUMERIC(10, 6),
  
  -- Failure Analysis
  failure_tags TEXT[], -- ['hallucination', 'low_specificity', 'wrong_tone', 'missing_context']
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_eval_results_case_model ON eval_results(case_id, model);
CREATE INDEX IF NOT EXISTS idx_eval_results_owner ON eval_results(owner_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE eval_results ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own eval results
CREATE POLICY "Users can manage their own eval results"
  ON eval_results FOR ALL
  USING (auth.uid() = owner_id);

-- ============================================================================
-- TRIGGERS: Update timestamps
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for leads table
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SUMMARY
-- ============================================================================

-- Tables created: leads, activities, eval_cases, eval_results
-- RLS enabled on all tables
-- Policies: owner_id = auth.uid() for all tables
-- Indexes added for common query patterns
-- Timestamp trigger for leads table
