-- Seed data for Grok SDR System
-- Run this AFTER creating a user account in the application

-- Note: Replace 'YOUR_USER_ID' with your actual auth.users ID
-- To get your user ID:
--   1. Sign up in the application
--   2. Run: SELECT id FROM auth.users WHERE email = 'your@email.com';
--   3. Copy the UUID and replace below

-- For now, we'll use auth.uid() which will work if you run this while logged in

-- ============================================================================
-- SEED: Demo Leads
-- ============================================================================

INSERT INTO leads (owner_id, full_name, email, company, title, linkedin_url, source, stage, score, notes) VALUES
  (
    auth.uid(),
    'Sarah Chen',
    'sarah.chen@techcorp.com',
    'TechCorp',
    'VP of Engineering',
    'https://linkedin.com/in/sarahchen',
    'inbound',
    'qualified',
    87,
    'Strong ICP fit. Responded to cold email about AI-powered SDR automation.'
  ),
  (
    auth.uid(),
    'Marcus Johnson',
    'm.johnson@scaleway.com',
    'Scaleway',
    'Head of Sales',
    'https://linkedin.com/in/marcusj',
    'outbound',
    'outreach',
    72,
    'Head of Sales at Series C startup. Company is scaling SDR team.'
  ),
  (
    auth.uid(),
    'Emily Rodriguez',
    'emily.r@novahealth.io',
    'NovaHealth',
    'Director of Operations',
    NULL,
    'inbound',
    'new',
    NULL,
    'Inbound from website form. Need to qualify.'
  ),
  (
    auth.uid(),
    'James Park',
    'james.park@finlogic.co',
    'FinLogic',
    'CTO',
    'https://linkedin.com/in/jamespark',
    'referral',
    'meeting',
    94,
    'Referred by existing customer. Very hot lead.'
  ),
  (
    auth.uid(),
    'Aisha Patel',
    'aisha@growthworks.io',
    'GrowthWorks',
    'CEO',
    'https://linkedin.com/in/aishapatel',
    'inbound',
    'qualified',
    81,
    'CEO of 50-person B2B SaaS company. Actively looking for SDR automation.'
  );

-- ============================================================================
-- SEED: Evaluation Test Cases
-- ============================================================================

INSERT INTO eval_cases (owner_id, name, category, input, expected, notes) VALUES
  (
    auth.uid(),
    'Enterprise SaaS Lead - Standard Qualification',
    'qualification',
    '{
      "lead": {
        "name": "Sarah Chen",
        "company": "TechCorp",
        "title": "VP of Engineering",
        "email": "sarah.chen@techcorp.com",
        "linkedin_url": "https://linkedin.com/in/sarahchen",
        "source": "inbound"
      },
      "product_context": "AI-powered SDR automation platform for B2B SaaS companies"
    }'::jsonb,
    '{
      "should_have": ["summary", "fit_signals", "risk_flags", "missing_info", "recommended_next_step"],
      "fit_signals_count": {"min": 2},
      "summary_length": {"min": 50, "max": 300}
    }'::jsonb,
    'Standard qualification test case for enterprise lead with clear ICP fit'
  ),
  (
    auth.uid(),
    'SMB Cold Outbound - Low Authority Role',
    'qualification',
    '{
      "lead": {
        "name": "Tom Williams",
        "company": "CloudBase",
        "title": "Senior Engineer",
        "email": "tom.w@cloudbase.dev",
        "source": "outbound"
      },
      "product_context": "AI-powered SDR automation platform for B2B SaaS companies"
    }'::jsonb,
    '{
      "should_have": ["summary", "fit_signals", "risk_flags"],
      "risk_flags_count": {"min": 1},
      "notes": "Should identify low decision-making authority as risk"
    }'::jsonb,
    'Edge case: technical role but not decision maker. Should flag this risk.'
  ),
  (
    auth.uid(),
    'High-Intent Inbound - Outreach Generation',
    'outreach',
    '{
      "lead": {
        "name": "Aisha Patel",
        "company": "GrowthWorks",
        "title": "CEO",
        "email": "aisha@growthworks.io",
        "source": "inbound"
      },
      "qualification_summary": "Strong ICP fit. CEO of 50-person B2B SaaS actively looking for SDR automation.",
      "score": 81,
      "fit_signals": [
        "Company size 50+ employees (target: 20-500)",
        "B2B SaaS vertical (ICP match)",
        "CEO role (decision maker)",
        "Actively researching SDR automation (high intent)"
      ]
    }'::jsonb,
    '{
      "should_have": ["subject", "body", "personalization_bullets"],
      "subject_length": {"max": 60},
      "body_paragraphs": {"min": 3, "max": 5},
      "personalization_count": {"min": 2}
    }'::jsonb,
    'Outreach test case for high-intent CEO. Should be personalized and concise.'
  ),
  (
    auth.uid(),
    'Ambiguous Company Size - Missing Data',
    'ambiguity',
    '{
      "lead": {
        "name": "Nina Kowalski",
        "company": "DataStream",
        "title": "VP of Product",
        "email": "nina.k@datastream.eu",
        "source": "outbound"
      },
      "product_context": "AI-powered SDR automation platform for B2B SaaS companies"
    }'::jsonb,
    '{
      "should_have": ["missing_info"],
      "missing_info_count": {"min": 2},
      "notes": "Should explicitly state missing: company size, funding, industry details"
    }'::jsonb,
    'Test handling of incomplete data. Should flag missing critical info clearly.'
  );

-- ============================================================================
-- SEED: Sample Activities (for demo purposes)
-- ============================================================================

-- Get the lead IDs we just created (this won't work in a single SQL file, 
-- but serves as documentation for manual seeding)

-- Example activity for lead creation
-- INSERT INTO activities (owner_id, lead_id, type, payload, status) 
-- SELECT 
--   auth.uid(),
--   id,
--   'lead_created',
--   jsonb_build_object('source', source, 'initial_stage', stage),
--   'success'
-- FROM leads WHERE owner_id = auth.uid() AND email = 'sarah.chen@techcorp.com';

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Run these to verify seed data was inserted correctly:

-- SELECT COUNT(*) as lead_count FROM leads WHERE owner_id = auth.uid();
-- SELECT COUNT(*) as eval_case_count FROM eval_cases WHERE owner_id = auth.uid();

-- SELECT full_name, company, stage, score FROM leads WHERE owner_id = auth.uid() ORDER BY created_at;
-- SELECT name, category FROM eval_cases WHERE owner_id = auth.uid() ORDER BY created_at;
