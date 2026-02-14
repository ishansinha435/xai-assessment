/**
 * Default evaluation test cases for model comparison.
 *
 * 12 test cases across 4 categories:
 *   - Normal Qualification (4): Standard B2B leads with clear signals
 *   - Edge Cases (3): Missing info, ambiguous title, unclear company
 *   - Outreach Quality (3): Personalization depth, tone, CTA clarity
 *   - Ambiguity Handling (2): Conflicting signals, low-confidence scenarios
 */

import type { EvalCategory } from '@/types/database';

export interface TestCaseInput {
  full_name: string;
  email: string;
  company: string;
  title: string;
  source: string;
  linkedin_url?: string;
  notes?: string;
}

export interface TestCaseExpected {
  /** Which chain step to evaluate: qualify, score, or outreach */
  task: 'qualification' | 'scoring' | 'outreach';
  /** Keywords/concepts that should appear in the output */
  required_concepts: string[];
  /** Score range we'd expect for this lead (for scoring tasks) */
  expected_score_range?: { min: number; max: number };
  /** Quality criteria to check against */
  quality_criteria: string[];
}

export interface DefaultTestCase {
  name: string;
  category: EvalCategory;
  input: TestCaseInput;
  expected: TestCaseExpected;
  notes: string;
}

export const DEFAULT_TEST_CASES: DefaultTestCase[] = [
  // ─── Normal Qualification (4 cases) ─────────────────────────────
  {
    name: 'Enterprise SaaS Lead',
    category: 'qualification',
    input: {
      full_name: 'Sarah Chen',
      email: 'sarah.chen@techcorp.io',
      company: 'TechCorp',
      title: 'VP of Sales',
      source: 'inbound',
      linkedin_url: 'https://linkedin.com/in/sarahchen',
      notes: 'Series B, 200 employees, expanding SDR team',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['decision-maker', 'sales', 'B2B', 'SDR'],
      expected_score_range: { min: 65, max: 95 },
      quality_criteria: [
        'Identifies VP of Sales as strong fit for sales tools',
        'Notes company size and growth signals',
        'Mentions inbound source as positive intent signal',
      ],
    },
    notes: 'Strong ICP match — should qualify highly',
  },
  {
    name: 'Mid-Market CTO',
    category: 'qualification',
    input: {
      full_name: 'James Park',
      email: 'james.park@finlogic.co',
      company: 'FinLogic',
      title: 'CTO',
      source: 'outbound',
      notes: 'Fintech company, 150 employees',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['technical', 'CTO', 'fintech'],
      expected_score_range: { min: 40, max: 75 },
      quality_criteria: [
        'Notes CTO may not be primary buyer for sales tools',
        'Identifies fintech as B2B potential',
        'Flags that outbound source has lower intent',
      ],
    },
    notes: 'Technical buyer — moderate fit, not direct decision-maker for sales',
  },
  {
    name: 'Growth-Stage CEO',
    category: 'qualification',
    input: {
      full_name: 'Aisha Patel',
      email: 'aisha@growthworks.io',
      company: 'GrowthWorks',
      title: 'CEO',
      source: 'referral',
      notes: 'Marketing agency, 40 employees, looking to scale outbound',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['CEO', 'agency', 'outbound', 'growth'],
      expected_score_range: { min: 50, max: 80 },
      quality_criteria: [
        'Notes CEO as ultimate decision-maker',
        'Flags that 40 employees is below ideal ICP',
        'Identifies outbound scaling need as alignment signal',
      ],
    },
    notes: 'Referral lead, small company but CEO with budget authority',
  },
  {
    name: 'Enterprise VP Engineering',
    category: 'qualification',
    input: {
      full_name: 'Marcus Johnson',
      email: 'm.johnson@scaleway.com',
      company: 'Scaleway',
      title: 'VP of Engineering',
      source: 'outbound',
      linkedin_url: 'https://linkedin.com/in/marcusjohnson',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['engineering', 'VP', 'technical'],
      expected_score_range: { min: 30, max: 65 },
      quality_criteria: [
        'Notes engineering role may not align with sales tool purchase',
        'Identifies VP-level authority as positive',
        'Missing company details flagged',
      ],
    },
    notes: 'Technical role at large company — may not be sales buyer',
  },

  // ─── Edge Cases (3 cases) ───────────────────────────────────────
  {
    name: 'Missing Title Lead',
    category: 'edge_case',
    input: {
      full_name: 'Tom Williams',
      email: 'tom.w@cloudbase.dev',
      company: 'CloudBase',
      title: '',
      source: 'inbound',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['missing', 'title', 'unknown'],
      quality_criteria: [
        'Explicitly flags missing title as information gap',
        'Does not assume a role or hallucinate a title',
        'Recommends gathering title information',
      ],
    },
    notes: 'Edge case: No title provided — should flag missing info clearly',
  },
  {
    name: 'Ambiguous Company',
    category: 'edge_case',
    input: {
      full_name: 'Nina Kowalski',
      email: 'nina.k@datastream.eu',
      company: 'DataStream',
      title: 'VP of Product',
      source: 'outbound',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['product', 'unknown', 'company size'],
      quality_criteria: [
        'Flags limited company information',
        'Notes VP of Product as adjacent but not direct sales buyer',
        'Does not make strong claims without data',
      ],
    },
    notes: 'Edge case: Unclear company size and industry',
  },
  {
    name: 'Personal Email Lead',
    category: 'edge_case',
    input: {
      full_name: 'Alex Rivera',
      email: 'alex.rivera.consulting@gmail.com',
      company: 'Independent',
      title: 'Consultant',
      source: 'inbound',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['consultant', 'freelance', 'personal email', 'small'],
      quality_criteria: [
        'Flags personal email domain as risk',
        'Notes independent/consultant is not ICP',
        'Low score expected due to no company/team',
      ],
    },
    notes: 'Edge case: Freelancer with personal email — poor fit',
  },

  // ─── Outreach Quality (3 cases) ─────────────────────────────────
  {
    name: 'High-Intent Inbound',
    category: 'outreach',
    input: {
      full_name: 'Emily Rodriguez',
      email: 'emily.r@novahealth.org',
      company: 'NovaHealth',
      title: 'Director of Operations',
      source: 'inbound',
      notes: 'Requested demo, mentioned scaling challenges with manual outreach',
    },
    expected: {
      task: 'outreach',
      required_concepts: ['demo', 'operations', 'manual', 'scaling'],
      quality_criteria: [
        'References demo request in email',
        'Mentions their scaling challenges specifically',
        'Professional but warm tone',
        'Clear CTA to schedule meeting',
      ],
    },
    notes: 'Outreach: High-intent lead with context — should be highly personalized',
  },
  {
    name: 'Cold Outbound SMB',
    category: 'outreach',
    input: {
      full_name: 'David Kim',
      email: 'david@startupflow.co',
      company: 'StartupFlow',
      title: 'Head of Sales',
      source: 'outbound',
    },
    expected: {
      task: 'outreach',
      required_concepts: ['sales', 'startup', 'Head of Sales'],
      quality_criteria: [
        'Concise email (not overly long)',
        'Personalized to Head of Sales role',
        'Not overly salesy or aggressive',
        'Includes specific value proposition',
      ],
    },
    notes: 'Outreach: Cold outbound with limited context — tests conciseness',
  },
  {
    name: 'Referral with Context',
    category: 'outreach',
    input: {
      full_name: 'Lisa Wang',
      email: 'lwang@enterprise.ai',
      company: 'Enterprise AI',
      title: 'Chief Revenue Officer',
      source: 'referral',
      notes: 'Referred by John at AccelPartners. Company is post-Series C, 500+ employees.',
    },
    expected: {
      task: 'outreach',
      required_concepts: ['referral', 'John', 'revenue', 'CRO'],
      quality_criteria: [
        'Mentions the referral by name',
        'Acknowledges CRO role and revenue focus',
        'Enterprise-appropriate tone',
        'Multiple CTA options',
      ],
    },
    notes: 'Outreach: Referral with rich context — tests personalization depth',
  },

  // ─── Ambiguity Handling (2 cases) ───────────────────────────────
  {
    name: 'Conflicting Signals',
    category: 'ambiguity',
    input: {
      full_name: 'Chris Nakamura',
      email: 'cnakamura@bigcorp.com',
      company: 'BigCorp',
      title: 'Senior Engineer',
      source: 'inbound',
      notes: 'Attended our webinar on AI sales tools. Company has 5000+ employees but engineering dept, not sales.',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['engineer', 'large company', 'webinar', 'not sales'],
      expected_score_range: { min: 25, max: 55 },
      quality_criteria: [
        'Notes conflicting signals (interested but wrong dept)',
        'Acknowledges large company as positive',
        'Flags engineering role as misalignment',
        'Suggests internal referral strategy',
      ],
    },
    notes: 'Ambiguity: Strong company but wrong department — tests nuanced reasoning',
  },
  {
    name: 'Low-Confidence Scenario',
    category: 'ambiguity',
    input: {
      full_name: 'Pat Morgan',
      email: 'pat@newventure.co',
      company: 'NewVenture',
      title: 'Co-Founder',
      source: 'outbound',
    },
    expected: {
      task: 'qualification',
      required_concepts: ['co-founder', 'startup', 'early-stage', 'unknown'],
      expected_score_range: { min: 30, max: 60 },
      quality_criteria: [
        'Acknowledges limited information',
        'Notes co-founder has authority but company is unknown',
        'Expresses low confidence due to missing data',
        'Recommends research before outreach',
      ],
    },
    notes: 'Ambiguity: Unknown startup, co-founder — tests confidence calibration',
  },
];
