/**
 * Token counting and cost estimation for Grok API calls.
 *
 * Note: These are estimates. The actual token count comes from the API response.
 * The estimator is used for pre-flight cost predictions and logging.
 */

import type { GrokModel, GrokUsage } from './types';

// ---------------------------------------------------------------------------
// Pricing (per 1M tokens, approximate as of Feb 2026)
// ---------------------------------------------------------------------------

interface ModelPricing {
  inputPer1M: number;
  outputPer1M: number;
}

const PRICING: Record<GrokModel, ModelPricing> = {
  'grok-3-mini': {
    inputPer1M: 0.30,
    outputPer1M: 0.50,
  },
  'grok-3': {
    inputPer1M: 3.00,
    outputPer1M: 15.00,
  },
};

// ---------------------------------------------------------------------------
// Cost estimation from actual usage
// ---------------------------------------------------------------------------

/**
 * Calculate estimated cost in USD from actual API usage data.
 */
export function estimateCost(model: GrokModel, usage: GrokUsage): number {
  const pricing = PRICING[model] ?? PRICING['grok-3-mini'];
  const inputCost = (usage.prompt_tokens / 1_000_000) * pricing.inputPer1M;
  const outputCost = (usage.completion_tokens / 1_000_000) * pricing.outputPer1M;
  return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000; // 6 decimal places
}

// ---------------------------------------------------------------------------
// Rough token estimation (pre-flight)
// ---------------------------------------------------------------------------

/**
 * Rough estimate of token count for a string.
 * Rule of thumb: ~4 characters per token for English text.
 * This is only used for pre-flight estimates, not billing.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Pre-flight cost estimate based on input text and expected output tokens.
 */
export function preflightCostEstimate(
  model: GrokModel,
  inputText: string,
  expectedOutputTokens: number,
): { estimatedInputTokens: number; estimatedCostUsd: number } {
  const estimatedInputTokens = estimateTokens(inputText);
  const pricing = PRICING[model] ?? PRICING['grok-3-mini'];
  const cost =
    (estimatedInputTokens / 1_000_000) * pricing.inputPer1M +
    (expectedOutputTokens / 1_000_000) * pricing.outputPer1M;

  return {
    estimatedInputTokens,
    estimatedCostUsd: Math.round(cost * 1_000_000) / 1_000_000,
  };
}

// ---------------------------------------------------------------------------
// Format helpers
// ---------------------------------------------------------------------------

/** Format cost in USD to a readable string like "$0.0012" */
export function formatCost(costUsd: number): string {
  if (costUsd < 0.01) {
    return `$${costUsd.toFixed(4)}`;
  }
  return `$${costUsd.toFixed(2)}`;
}

/** Format token count with comma separators */
export function formatTokens(count: number): string {
  return count.toLocaleString();
}
