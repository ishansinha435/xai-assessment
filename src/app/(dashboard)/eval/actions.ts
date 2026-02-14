'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { grokChatStructured } from '@/lib/grok/client';
import { buildQualifyMessages, buildScoreMessages, buildOutreachMessages } from '@/lib/grok/prompts';
import {
  qualificationSchema,
  scoreSchema,
  outreachSchema,
  QUALIFICATION_FALLBACK,
  SCORE_FALLBACK,
  getOutreachFallback,
} from '@/lib/validators/grok-schemas';
import { scoreEvalResult, type FailureTag } from '@/lib/eval/scoring';
import { DEFAULT_TEST_CASES, type TestCaseExpected } from '@/lib/eval/test-cases';
import type { GrokModel } from '@/lib/grok/types';
import type { Lead } from '@/types/database';

// ---------------------------------------------------------------------------
// Seed test cases into Supabase
// ---------------------------------------------------------------------------

export async function seedTestCases(): Promise<{ success: boolean; count: number; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, count: 0, error: 'Not authenticated' };

  // Check if cases already exist
  const { count } = await supabase
    .from('eval_cases')
    .select('*', { count: 'exact', head: true });

  if (count && count > 0) {
    return { success: true, count, error: 'Test cases already seeded' };
  }

  const rows = DEFAULT_TEST_CASES.map((tc) => ({
    owner_id: user.id,
    name: tc.name,
    category: tc.category,
    input: tc.input as unknown as Record<string, unknown>,
    expected: tc.expected as unknown as Record<string, unknown>,
    notes: tc.notes,
  }));

  const { error } = await supabase.from('eval_cases').insert(rows);
  if (error) return { success: false, count: 0, error: error.message };

  revalidatePath('/eval');
  return { success: true, count: rows.length };
}

// ---------------------------------------------------------------------------
// Run evaluation across selected models
// ---------------------------------------------------------------------------

export interface EvalRunProgress {
  total: number;
  completed: number;
  current: string;
}

export async function runEvaluation(
  models: GrokModel[],
): Promise<{ success: boolean; resultsCount: number; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, resultsCount: 0, error: 'Not authenticated' };

  // Fetch all test cases
  const { data: cases, error: casesError } = await supabase
    .from('eval_cases')
    .select('*')
    .order('created_at', { ascending: true });

  if (casesError || !cases || cases.length === 0) {
    return { success: false, resultsCount: 0, error: 'No test cases found. Seed them first.' };
  }

  // Clear previous results for these models
  for (const model of models) {
    await supabase
      .from('eval_results')
      .delete()
      .eq('owner_id', user.id)
      .eq('model', model);
  }

  let resultsCount = 0;

  // For each case × model: run evaluation
  for (const testCase of cases) {
    const expected = testCase.expected as unknown as TestCaseExpected;
    const input = testCase.input as unknown as Lead & Record<string, unknown>;

    // Build a mock lead object from the test case input
    const mockLead: Lead = {
      id: testCase.id,
      owner_id: user.id,
      full_name: (input.full_name as string) ?? 'Unknown',
      email: (input.email as string) ?? '',
      company: (input.company as string) ?? '',
      title: (input.title as string) ?? null,
      linkedin_url: (input.linkedin_url as string) ?? null,
      source: (input.source as string) ?? null,
      stage: 'new',
      score: null,
      last_qualified_at: null,
      notes: (input.notes as string) ?? null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    for (const model of models) {
      try {
        const result = await evaluateSingleCase(mockLead, expected, model, user.id);

        // Store result
        const { error: insertError } = await supabase.from('eval_results').insert({
          owner_id: user.id,
          case_id: testCase.id,
          model,
          output: result.output as Record<string, unknown>,
          scores: result.scores as Record<string, unknown>,
          latency_ms: result.latencyMs,
          tokens_in: result.tokensIn,
          tokens_out: result.tokensOut,
          cost_est_usd: result.costEstUsd,
          failure_tags: result.failureTags,
        });

        if (insertError) {
          console.error('[eval] Failed to store result:', insertError);
        } else {
          resultsCount++;
        }
      } catch (err) {
        console.error(`[eval] Error evaluating "${testCase.name}" with ${model}:`, err);
      }
    }
  }

  revalidatePath('/eval');
  return { success: true, resultsCount };
}

// ---------------------------------------------------------------------------
// Internal: evaluate a single test case with a specific model
// ---------------------------------------------------------------------------

async function evaluateSingleCase(
  lead: Lead,
  expected: TestCaseExpected,
  model: GrokModel,
  userId: string,
): Promise<{
  output: Record<string, unknown>;
  scores: unknown;
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  costEstUsd: number;
  failureTags: FailureTag[];
}> {
  let output: Record<string, unknown> = {};
  let schemaValid = false;
  let latencyMs = 0;
  let tokensIn = 0;
  let tokensOut = 0;
  let costEstUsd = 0;

  if (expected.task === 'qualification') {
    const response = await grokChatStructured(
      { messages: buildQualifyMessages(lead), step: 'qualify', model, userId },
      qualificationSchema,
    );

    if (response.success) {
      output = response.data as unknown as Record<string, unknown>;
      schemaValid = true;
      latencyMs = response.latencyMs;
      tokensIn = response.usage.prompt_tokens;
      tokensOut = response.usage.completion_tokens;
      costEstUsd = response.costEstUsd;
    } else {
      output = QUALIFICATION_FALLBACK as unknown as Record<string, unknown>;
      schemaValid = false;
    }
  } else if (expected.task === 'scoring') {
    // For scoring, we first need to qualify then score
    const qualResponse = await grokChatStructured(
      { messages: buildQualifyMessages(lead), step: 'qualify', model, userId },
      qualificationSchema,
    );
    const qualData = qualResponse.success ? qualResponse.data : QUALIFICATION_FALLBACK;

    const scoreResponse = await grokChatStructured(
      { messages: buildScoreMessages(lead, qualData), step: 'score', model, userId },
      scoreSchema,
    );

    if (scoreResponse.success) {
      output = scoreResponse.data as unknown as Record<string, unknown>;
      schemaValid = true;
      latencyMs = scoreResponse.latencyMs;
      tokensIn = scoreResponse.usage.prompt_tokens;
      tokensOut = scoreResponse.usage.completion_tokens;
      costEstUsd = scoreResponse.costEstUsd;
    } else {
      output = SCORE_FALLBACK as unknown as Record<string, unknown>;
      schemaValid = false;
    }
  } else if (expected.task === 'outreach') {
    // For outreach, we need qualify → score → outreach
    const qualResponse = await grokChatStructured(
      { messages: buildQualifyMessages(lead), step: 'qualify', model, userId },
      qualificationSchema,
    );
    const qualData = qualResponse.success ? qualResponse.data : QUALIFICATION_FALLBACK;

    const scoreResponse = await grokChatStructured(
      { messages: buildScoreMessages(lead, qualData), step: 'score', model, userId },
      scoreSchema,
    );
    const scoreData = scoreResponse.success ? scoreResponse.data : SCORE_FALLBACK;

    const outreachResponse = await grokChatStructured(
      { messages: buildOutreachMessages(lead, qualData, scoreData), step: 'outreach', model, userId },
      outreachSchema,
    );

    if (outreachResponse.success) {
      output = outreachResponse.data as unknown as Record<string, unknown>;
      schemaValid = true;
      latencyMs = outreachResponse.latencyMs;
      tokensIn = outreachResponse.usage.prompt_tokens;
      tokensOut = outreachResponse.usage.completion_tokens;
      costEstUsd = outreachResponse.costEstUsd;
    } else {
      output = getOutreachFallback(lead.full_name, lead.company) as unknown as Record<string, unknown>;
      schemaValid = false;
    }
  }

  // Score the result against expected criteria
  const { scores, failureTags } = scoreEvalResult(output, expected, schemaValid);

  return {
    output,
    scores: scores as unknown as Record<string, unknown>,
    latencyMs,
    tokensIn,
    tokensOut,
    costEstUsd,
    failureTags,
  };
}
