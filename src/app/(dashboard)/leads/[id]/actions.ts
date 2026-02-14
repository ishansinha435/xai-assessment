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
  type QualificationOutput,
  type ScoreOutput,
  type OutreachOutput,
} from '@/lib/validators/grok-schemas';
import type { GrokModel, GrokResponse } from '@/lib/grok/types';
import type { Lead, ActivityType, ActivityStatus } from '@/types/database';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChainStepResult<T> {
  data: T;
  status: ActivityStatus;
  model: string;
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  costEstUsd: number;
  isDegraded: boolean;
}

interface RunChainResult {
  success: boolean;
  qualification: QualificationOutput;
  score: ScoreOutput;
  outreach: OutreachOutput;
  isDegraded: boolean;
  error?: string;
}

// ---------------------------------------------------------------------------
// Helper: log activity to Supabase
// ---------------------------------------------------------------------------

async function logActivity(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ownerId: string,
  leadId: string,
  type: ActivityType,
  payload: unknown,
  status: ActivityStatus,
  meta: {
    model?: string;
    latencyMs?: number;
    tokensIn?: number;
    tokensOut?: number;
    costEstUsd?: number;
  } = {},
) {
  const { error } = await supabase.from('activities').insert({
    owner_id: ownerId,
    lead_id: leadId,
    type,
    payload: payload as Record<string, unknown>,
    status,
    model: meta.model ?? null,
    latency_ms: meta.latencyMs ?? null,
    tokens_in: meta.tokensIn ?? null,
    tokens_out: meta.tokensOut ?? null,
    cost_est_usd: meta.costEstUsd ?? null,
  });

  if (error) {
    console.error(`[actions] Failed to log activity (${type}):`, error);
  }
}

// ---------------------------------------------------------------------------
// Helper: process a single chain step
// ---------------------------------------------------------------------------

async function runStep<T>(
  response: GrokResponse<T>,
  fallback: T,
): Promise<ChainStepResult<T>> {
  if (response.success) {
    return {
      data: response.data,
      status: 'success',
      model: response.model,
      latencyMs: response.latencyMs,
      tokensIn: response.usage.prompt_tokens,
      tokensOut: response.usage.completion_tokens,
      costEstUsd: response.costEstUsd,
      isDegraded: false,
    };
  }

  // Degraded — use fallback
  console.warn('[actions] Step failed, using fallback:', response.error);
  return {
    data: fallback,
    status: 'degraded',
    model: 'fallback',
    latencyMs: 0,
    tokensIn: 0,
    tokensOut: 0,
    costEstUsd: 0,
    isDegraded: true,
  };
}

// ---------------------------------------------------------------------------
// Public: Run full AI chain (Qualify → Score → Outreach)
// ---------------------------------------------------------------------------

export async function runLeadQualification(
  leadId: string,
  model?: GrokModel,
): Promise<RunChainResult> {
  const supabase = await createClient();

  // 1. Auth check
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return {
      success: false,
      qualification: QUALIFICATION_FALLBACK,
      score: SCORE_FALLBACK,
      outreach: getOutreachFallback('', ''),
      isDegraded: true,
      error: 'Not authenticated',
    };
  }

  // 2. Fetch lead
  const { data: lead, error: leadError } = await supabase
    .from('leads')
    .select('*')
    .eq('id', leadId)
    .single();

  if (leadError || !lead) {
    return {
      success: false,
      qualification: QUALIFICATION_FALLBACK,
      score: SCORE_FALLBACK,
      outreach: getOutreachFallback('', ''),
      isDegraded: true,
      error: 'Lead not found',
    };
  }

  let isDegraded = false;

  // ─── Step 1: Qualify ────────────────────────────────────────────────
  const qualifyResponse = await grokChatStructured(
    {
      messages: buildQualifyMessages(lead as Lead),
      step: 'qualify',
      model,
      userId: user.id,
    },
    qualificationSchema,
  );

  const qualifyResult = await runStep(qualifyResponse, QUALIFICATION_FALLBACK);
  isDegraded = isDegraded || qualifyResult.isDegraded;

  // Log qualify activity
  await logActivity(supabase, user.id, leadId, 'grok_qualify', qualifyResult.data, qualifyResult.status, {
    model: qualifyResult.model,
    latencyMs: qualifyResult.latencyMs,
    tokensIn: qualifyResult.tokensIn,
    tokensOut: qualifyResult.tokensOut,
    costEstUsd: qualifyResult.costEstUsd,
  });

  // ─── Step 2: Score ──────────────────────────────────────────────────
  const scoreResponse = await grokChatStructured(
    {
      messages: buildScoreMessages(lead as Lead, qualifyResult.data),
      step: 'score',
      model,
      userId: user.id,
    },
    scoreSchema,
  );

  const scoreResult = await runStep(scoreResponse, SCORE_FALLBACK);
  isDegraded = isDegraded || scoreResult.isDegraded;

  // Log score activity
  await logActivity(supabase, user.id, leadId, 'grok_score', scoreResult.data, scoreResult.status, {
    model: scoreResult.model,
    latencyMs: scoreResult.latencyMs,
    tokensIn: scoreResult.tokensIn,
    tokensOut: scoreResult.tokensOut,
    costEstUsd: scoreResult.costEstUsd,
  });

  // ─── Step 3: Outreach ───────────────────────────────────────────────
  const outreachResponse = await grokChatStructured(
    {
      messages: buildOutreachMessages(lead as Lead, qualifyResult.data, scoreResult.data),
      step: 'outreach',
      model,
      userId: user.id,
    },
    outreachSchema,
  );

  const outreachFallback = getOutreachFallback(lead.full_name, lead.company);
  const outreachResult = await runStep(outreachResponse, outreachFallback);
  isDegraded = isDegraded || outreachResult.isDegraded;

  // Log outreach activity
  await logActivity(supabase, user.id, leadId, 'grok_outreach', outreachResult.data, outreachResult.status, {
    model: outreachResult.model,
    latencyMs: outreachResult.latencyMs,
    tokensIn: outreachResult.tokensIn,
    tokensOut: outreachResult.tokensOut,
    costEstUsd: outreachResult.costEstUsd,
  });

  // ─── Update lead ───────────────────────────────────────────────────
  const updatePayload: Record<string, unknown> = {
    score: scoreResult.data.score,
    last_qualified_at: new Date().toISOString(),
  };

  // Auto-progress stage from "new" to "qualified" on first run
  if (lead.stage === 'new') {
    updatePayload.stage = 'qualified';
  }

  const { error: updateError } = await supabase
    .from('leads')
    .update(updatePayload)
    .eq('id', leadId);

  if (updateError) {
    console.error('[actions] Failed to update lead:', updateError);
  }

  // Log degraded mode activity if any step used fallback
  if (isDegraded) {
    await logActivity(supabase, user.id, leadId, 'degraded_mode', {
      message: 'One or more AI chain steps used fallback outputs',
      qualifyDegraded: qualifyResult.isDegraded,
      scoreDegraded: scoreResult.isDegraded,
      outreachDegraded: outreachResult.isDegraded,
    }, 'degraded');
  }

  // Revalidate the page to reflect new data
  revalidatePath(`/leads/${leadId}`);
  revalidatePath('/leads');

  return {
    success: true,
    qualification: qualifyResult.data,
    score: scoreResult.data,
    outreach: outreachResult.data,
    isDegraded,
  };
}

// ---------------------------------------------------------------------------
// Public: Run single outreach generation (for "Generate Outreach" button)
// ---------------------------------------------------------------------------

export async function generateOutreach(
  leadId: string,
  model?: GrokModel,
): Promise<{ success: boolean; outreach?: OutreachOutput; error?: string }> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }

  // Fetch lead
  const { data: lead, error: leadError } = await supabase
    .from('leads')
    .select('*')
    .eq('id', leadId)
    .single();

  if (leadError || !lead) {
    return { success: false, error: 'Lead not found' };
  }

  // Fetch latest qualify and score activities for context
  const { data: activities } = await supabase
    .from('activities')
    .select('*')
    .eq('lead_id', leadId)
    .in('type', ['grok_qualify', 'grok_score'])
    .order('created_at', { ascending: false })
    .limit(2);

  const qualifyActivity = activities?.find((a) => a.type === 'grok_qualify');
  const scoreActivity = activities?.find((a) => a.type === 'grok_score');

  const qualifyData = (qualifyActivity?.payload as unknown as QualificationOutput) ?? QUALIFICATION_FALLBACK;
  const scoreData = (scoreActivity?.payload as unknown as ScoreOutput) ?? SCORE_FALLBACK;

  const response = await grokChatStructured(
    {
      messages: buildOutreachMessages(lead as Lead, qualifyData, scoreData),
      step: 'outreach',
      model,
      userId: user.id,
    },
    outreachSchema,
  );

  const fallback = getOutreachFallback(lead.full_name, lead.company);
  const result = await runStep(response, fallback);

  await logActivity(supabase, user.id, leadId, 'grok_outreach', result.data, result.status, {
    model: result.model,
    latencyMs: result.latencyMs,
    tokensIn: result.tokensIn,
    tokensOut: result.tokensOut,
    costEstUsd: result.costEstUsd,
  });

  revalidatePath(`/leads/${leadId}`);

  return { success: true, outreach: result.data };
}

// ---------------------------------------------------------------------------
// Public: Change lead stage with activity logging
// ---------------------------------------------------------------------------

export async function changeLeadStage(
  leadId: string,
  newStage: string,
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }

  // Fetch current lead to get previous stage
  const { data: lead, error: leadError } = await supabase
    .from('leads')
    .select('stage')
    .eq('id', leadId)
    .single();

  if (leadError || !lead) {
    return { success: false, error: 'Lead not found' };
  }

  const previousStage = lead.stage;

  // Don't log if stage hasn't changed
  if (previousStage === newStage) {
    return { success: true };
  }

  // Update the lead's stage
  const { error: updateError } = await supabase
    .from('leads')
    .update({ stage: newStage })
    .eq('id', leadId);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  // Log the stage change as an activity
  await logActivity(supabase, user.id, leadId, 'stage_changed', {
    previous_stage: previousStage,
    new_stage: newStage,
  }, 'success');

  revalidatePath(`/leads/${leadId}`);
  revalidatePath('/leads');

  return { success: true };
}
