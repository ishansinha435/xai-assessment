/**
 * Prompt templates for the 3-step AI chain: Qualify → Score → Outreach.
 *
 * Each function builds the messages array for a specific chain step.
 * Keep prompts concise to minimize token usage (cost control).
 */

import type { GrokMessage } from './types';
import type { QualificationOutput, ScoreOutput } from '../validators/grok-schemas';
import type { Lead } from '@/types/database';

// ---------------------------------------------------------------------------
// Product context (static — what we sell)
// ---------------------------------------------------------------------------

const PRODUCT_DESCRIPTION = `We provide an AI-powered enterprise sales automation platform that helps B2B companies:
- Automate lead qualification and scoring
- Generate personalized outreach at scale
- Track pipeline progression with AI-driven insights
Our ideal customers are B2B companies with 50+ employees that have dedicated sales/SDR teams.`;

// ---------------------------------------------------------------------------
// Step 1: Qualify
// ---------------------------------------------------------------------------

export function buildQualifyMessages(lead: Lead): GrokMessage[] {
  const leadJson = JSON.stringify({
    name: lead.full_name,
    email: lead.email,
    company: lead.company,
    title: lead.title ?? 'Unknown',
    source: lead.source ?? 'Unknown',
    linkedin_url: lead.linkedin_url ?? null,
  });

  return [
    {
      role: 'system',
      content: `You are an expert SDR (Sales Development Representative) analyst. Analyze the provided lead and determine if they are a good fit for our product. Be specific, grounded in the data provided, and honest about unknowns. If information is missing, state it clearly.

Return ONLY valid JSON matching this exact structure:
{
  "summary": "2-3 sentence assessment",
  "fit_signals": ["array of reasons they might care about our product"],
  "missing_info": ["array of information gaps that should be filled"],
  "risk_flags": ["array of concerns or red flags"],
  "recommended_next_step": "single clear next action"
}`,
    },
    {
      role: 'user',
      content: `Analyze this lead for qualification:

Lead: ${leadJson}

Product: ${PRODUCT_DESCRIPTION}`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Step 2: Score
// ---------------------------------------------------------------------------

const DEFAULT_RUBRIC = {
  factors: [
    { name: 'Title/Role Fit', weight: 25, description: 'Is this person a decision-maker or influencer for sales tools?' },
    { name: 'Company Fit', weight: 25, description: 'Does the company match our ICP (B2B, 50+ employees, has SDR team)?' },
    { name: 'Intent Signals', weight: 20, description: 'Are there signals of active interest or need?' },
    { name: 'Budget Authority', weight: 15, description: 'Does this person likely control or influence budget?' },
    { name: 'Timing', weight: 15, description: 'Are there signals suggesting good timing (growth, hiring, new initiatives)?' },
  ],
};

export function buildScoreMessages(
  lead: Lead,
  qualifyOutput: QualificationOutput,
): GrokMessage[] {
  const leadJson = JSON.stringify({
    name: lead.full_name,
    company: lead.company,
    title: lead.title ?? 'Unknown',
    source: lead.source ?? 'Unknown',
  });

  return [
    {
      role: 'system',
      content: `You are an expert lead scoring analyst. Score this lead 0-100 based on the qualification analysis and scoring rubric. Be precise with your scoring — justify each factor with specific reasoning.

Return ONLY valid JSON matching this exact structure:
{
  "score": 0-100,
  "score_breakdown": [
    { "factor": "factor name", "points": number out of max weight, "reasoning": "why this score" }
  ],
  "confidence": 0.0-1.0,
  "rationale": "2-3 sentence overall scoring rationale"
}`,
    },
    {
      role: 'user',
      content: `Score this lead:

Lead: ${leadJson}
Qualification Analysis: ${JSON.stringify(qualifyOutput)}
Scoring Rubric: ${JSON.stringify(DEFAULT_RUBRIC)}`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Step 3: Outreach
// ---------------------------------------------------------------------------

export function buildOutreachMessages(
  lead: Lead,
  qualifyOutput: QualificationOutput,
  scoreOutput: ScoreOutput,
): GrokMessage[] {
  return [
    {
      role: 'system',
      content: `You are an expert SDR copywriter. Write a personalized, professional cold email to this lead. The email should be concise (3-4 short paragraphs), reference specific details about their role/company, and include a clear CTA. Tone: professional but warm, not salesy.

Return ONLY valid JSON matching this exact structure:
{
  "subject": "email subject line (under 60 chars)",
  "body": "full email body (3-4 paragraphs)",
  "personalization_bullets": ["what you personalized and why"],
  "cta_variants": ["2-3 alternative CTA options"]
}`,
    },
    {
      role: 'user',
      content: `Write a personalized outreach email for this lead:

Lead: ${lead.full_name}, ${lead.title ?? 'Unknown title'} at ${lead.company}
Email: ${lead.email}
Qualification Summary: ${qualifyOutput.summary}
Fit Signals: ${qualifyOutput.fit_signals.join(', ')}
Score: ${scoreOutput.score}/100 (${scoreOutput.rationale})
Tone: Professional, consultative`,
    },
  ];
}
