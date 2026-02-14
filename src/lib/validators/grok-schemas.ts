/**
 * Zod schemas for Grok AI chain outputs.
 *
 * Each step in the AI chain (Qualify → Score → Outreach) produces structured
 * JSON validated against these schemas. If validation fails, the client
 * attempts a single repair before falling back to graceful degradation.
 */

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Step 1: Qualification Output
// ---------------------------------------------------------------------------

export const qualificationSchema = z.object({
  summary: z.string().min(1, 'Summary is required'),
  fit_signals: z.array(z.string()).min(0),
  missing_info: z.array(z.string()).min(0),
  risk_flags: z.array(z.string()).min(0),
  recommended_next_step: z.string().min(1, 'Recommended next step is required'),
});

export type QualificationOutput = z.infer<typeof qualificationSchema>;

/** Fallback qualification when Grok is unavailable */
export const QUALIFICATION_FALLBACK: QualificationOutput = {
  summary: 'Automatic qualification is currently unavailable. Manual review recommended.',
  fit_signals: [],
  missing_info: ['AI qualification pending – please review manually'],
  risk_flags: ['Auto-qualification unavailable'],
  recommended_next_step: 'Review lead manually and update qualification when AI service recovers.',
};

// ---------------------------------------------------------------------------
// Step 2: Score Output
// ---------------------------------------------------------------------------

export const scoreBreakdownItemSchema = z.object({
  factor: z.string(),
  points: z.number(),
  reasoning: z.string(),
});

export const scoreSchema = z.object({
  score: z.number().int().min(0).max(100),
  score_breakdown: z.array(scoreBreakdownItemSchema).min(1),
  confidence: z.number().min(0).max(1),
  rationale: z.string().min(1, 'Rationale is required'),
});

export type ScoreOutput = z.infer<typeof scoreSchema>;
export type ScoreBreakdownItem = z.infer<typeof scoreBreakdownItemSchema>;

/** Fallback score when Grok is unavailable */
export const SCORE_FALLBACK: ScoreOutput = {
  score: 50,
  score_breakdown: [
    {
      factor: 'Auto-scoring unavailable',
      points: 50,
      reasoning: 'Default neutral score applied. AI scoring service is currently unavailable.',
    },
  ],
  confidence: 0,
  rationale: 'Auto-scoring unavailable. A neutral score of 50 has been applied pending manual review.',
};

// ---------------------------------------------------------------------------
// Step 3: Outreach Email Output
// ---------------------------------------------------------------------------

export const outreachSchema = z.object({
  subject: z.string().max(80, 'Subject must be under 80 characters'),
  body: z.string().min(1, 'Email body is required'),
  personalization_bullets: z.array(z.string()).min(0),
  cta_variants: z.array(z.string()).optional(),
});

export type OutreachOutput = z.infer<typeof outreachSchema>;

/** Fallback outreach when Grok is unavailable */
export function getOutreachFallback(leadName: string, company: string): OutreachOutput {
  return {
    subject: `Quick question about ${company}`,
    body: `Hi ${leadName},\n\nI came across ${company} and was impressed by your work. I'd love to learn more about your current priorities and explore whether we might be able to help.\n\nWould you be open to a brief conversation this week?\n\nBest regards`,
    personalization_bullets: ['Company name substitution only – AI outreach was unavailable'],
    cta_variants: ['Schedule a 15-minute call', 'Reply to this email'],
  };
}

// ---------------------------------------------------------------------------
// Combined chain result (all 3 steps)
// ---------------------------------------------------------------------------

export const fullChainResultSchema = z.object({
  qualification: qualificationSchema,
  score: scoreSchema,
  outreach: outreachSchema,
});

export type FullChainResult = z.infer<typeof fullChainResultSchema>;
