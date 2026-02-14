/**
 * Evaluation scoring: metrics calculation and failure tagging.
 *
 * Metrics:
 *   - Accuracy: Did the output pass Zod schema validation?
 *   - Relevance: Heuristic 0-5 based on expected concepts present in output
 *   - Latency: From API response
 *   - Tokens/Cost: From API response
 *
 * Failure tags: hallucination, low_specificity, wrong_tone, missing_context, schema_invalid
 */

import type { TestCaseExpected } from './test-cases';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface EvalScores {
  accuracy: number;       // 1.0 = schema valid, 0.0 = schema invalid
  relevance: number;      // 0-5 heuristic score
  concept_coverage: number; // 0.0-1.0 fraction of expected concepts found
}

export type FailureTag =
  | 'hallucination'
  | 'low_specificity'
  | 'wrong_tone'
  | 'missing_context'
  | 'schema_invalid'
  | 'low_confidence'
  | 'score_out_of_range';

// ---------------------------------------------------------------------------
// Score a single evaluation result
// ---------------------------------------------------------------------------

export function scoreEvalResult(
  output: Record<string, unknown>,
  expected: TestCaseExpected,
  schemaValid: boolean,
): { scores: EvalScores; failureTags: FailureTag[] } {
  const failureTags: FailureTag[] = [];

  // 1. Accuracy: schema validation
  const accuracy = schemaValid ? 1.0 : 0.0;
  if (!schemaValid) {
    failureTags.push('schema_invalid');
  }

  // 2. Concept coverage: check which expected concepts appear in the output text
  const outputText = JSON.stringify(output).toLowerCase();
  const conceptHits = expected.required_concepts.filter((concept) =>
    outputText.includes(concept.toLowerCase()),
  );
  const conceptCoverage =
    expected.required_concepts.length > 0
      ? conceptHits.length / expected.required_concepts.length
      : 1.0;

  // 3. Relevance: heuristic 0-5 based on concept coverage + quality checks
  let relevance = Math.round(conceptCoverage * 4); // 0-4 from concepts

  // Bonus point for meeting quality criteria (check a few basic heuristics)
  const qualityHits = expected.quality_criteria.filter((criteria) => {
    const keywords = criteria.toLowerCase().split(/\s+/).filter((w) => w.length > 4);
    const matchCount = keywords.filter((kw) => outputText.includes(kw)).length;
    return matchCount >= Math.ceil(keywords.length * 0.3);
  });
  if (qualityHits.length >= expected.quality_criteria.length * 0.5) {
    relevance = Math.min(5, relevance + 1);
  }

  // 4. Failure tagging
  // Low specificity: few concepts matched and output is short
  if (conceptCoverage < 0.3 && schemaValid) {
    failureTags.push('low_specificity');
  }

  // Missing context: explicitly mentions "unknown" or "missing" a lot
  const missingCount = (outputText.match(/unknown|missing|unavailable|not provided/gi) || []).length;
  if (missingCount > 3) {
    failureTags.push('missing_context');
  }

  // Score out of range check (for scoring tasks)
  if (expected.task === 'scoring' && expected.expected_score_range) {
    const score = output.score as number | undefined;
    if (score != null) {
      if (score < expected.expected_score_range.min || score > expected.expected_score_range.max) {
        failureTags.push('score_out_of_range');
      }
    }
  }

  // Qualification: check for score range in expected
  if (expected.task === 'qualification' && expected.expected_score_range) {
    // Score comes from a separate step, but qualification output may influence it
    // We check the qualification output for confidence signals
    const confidence = output.confidence as number | undefined;
    if (confidence != null && confidence < 0.3) {
      failureTags.push('low_confidence');
    }
  }

  // Outreach: check for generic tone indicators
  if (expected.task === 'outreach') {
    const body = (output.body as string) ?? '';
    const genericPhrases = ['hope this finds you', 'reaching out because', 'synergy', 'touch base'];
    const genericCount = genericPhrases.filter((p) => body.toLowerCase().includes(p)).length;
    if (genericCount >= 2) {
      failureTags.push('wrong_tone');
    }
  }

  return {
    scores: { accuracy, relevance, concept_coverage: conceptCoverage },
    failureTags,
  };
}

// ---------------------------------------------------------------------------
// Generate recommendations from aggregated results
// ---------------------------------------------------------------------------

export interface AggregatedMetrics {
  model: string;
  totalCases: number;
  avgRelevance: number;
  avgLatencyMs: number;
  avgTokens: number;
  avgCostUsd: number;
  schemaPassRate: number;
  topFailureTags: { tag: string; count: number }[];
}

export function aggregateMetrics(
  results: Array<{
    model: string;
    scores: EvalScores;
    latencyMs: number;
    tokens: number;
    costUsd: number;
    failureTags: string[];
  }>,
): AggregatedMetrics[] {
  const byModel = new Map<string, typeof results>();

  for (const r of results) {
    const existing = byModel.get(r.model) ?? [];
    existing.push(r);
    byModel.set(r.model, existing);
  }

  const aggregated: AggregatedMetrics[] = [];

  for (const [model, modelResults] of byModel) {
    const n = modelResults.length;
    const avgRelevance = modelResults.reduce((s, r) => s + r.scores.relevance, 0) / n;
    const avgLatencyMs = modelResults.reduce((s, r) => s + r.latencyMs, 0) / n;
    const avgTokens = modelResults.reduce((s, r) => s + r.tokens, 0) / n;
    const avgCostUsd = modelResults.reduce((s, r) => s + r.costUsd, 0) / n;
    const schemaPassRate = modelResults.filter((r) => r.scores.accuracy === 1.0).length / n;

    // Count failure tags
    const tagCounts = new Map<string, number>();
    for (const r of modelResults) {
      for (const tag of r.failureTags) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }
    const topFailureTags = [...tagCounts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    aggregated.push({
      model,
      totalCases: n,
      avgRelevance: Math.round(avgRelevance * 10) / 10,
      avgLatencyMs: Math.round(avgLatencyMs),
      avgTokens: Math.round(avgTokens),
      avgCostUsd: Math.round(avgCostUsd * 10000) / 10000,
      schemaPassRate: Math.round(schemaPassRate * 100),
      topFailureTags,
    });
  }

  return aggregated.sort((a, b) => b.avgRelevance - a.avgRelevance);
}

export function generateRecommendations(metrics: AggregatedMetrics[]): string[] {
  if (metrics.length === 0) return ['No evaluation data available.'];

  const recommendations: string[] = [];

  // Best model by relevance
  const bestByRelevance = metrics[0];
  if (metrics.length > 1) {
    const second = metrics[1];
    recommendations.push(
      `**${bestByRelevance.model}** achieves higher average relevance (${bestByRelevance.avgRelevance}/5 vs ${second.avgRelevance}/5). ` +
        `Recommend for qualification and scoring steps where output quality is critical.`,
    );

    // Speed comparison
    const faster = metrics.reduce((a, b) => (a.avgLatencyMs < b.avgLatencyMs ? a : b));
    if (faster.model !== bestByRelevance.model) {
      recommendations.push(
        `**${faster.model}** is ${Math.round(((bestByRelevance.avgLatencyMs - faster.avgLatencyMs) / bestByRelevance.avgLatencyMs) * 100)}% faster ` +
          `(avg ${faster.avgLatencyMs}ms vs ${bestByRelevance.avgLatencyMs}ms). ` +
          `Consider for outreach generation where latency matters more.`,
      );
    }

    // Cost comparison
    const cheaper = metrics.reduce((a, b) => (a.avgCostUsd < b.avgCostUsd ? a : b));
    if (cheaper.model !== bestByRelevance.model) {
      recommendations.push(
        `**${cheaper.model}** is more cost-efficient ($${cheaper.avgCostUsd.toFixed(4)}/call vs $${bestByRelevance.avgCostUsd.toFixed(4)}/call). ` +
          `Consider for high-volume, lower-stakes pre-screening.`,
      );
    }
  } else {
    recommendations.push(
      `**${bestByRelevance.model}** achieved avg relevance ${bestByRelevance.avgRelevance}/5 with ${bestByRelevance.schemaPassRate}% schema compliance.`,
    );
  }

  // Top failure pattern
  const allTags = metrics.flatMap((m) => m.topFailureTags);
  const mergedTags = new Map<string, number>();
  for (const t of allTags) {
    mergedTags.set(t.tag, (mergedTags.get(t.tag) ?? 0) + t.count);
  }
  const topTag = [...mergedTags.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topTag && topTag[1] > 1) {
    const tagAdvice: Record<string, string> = {
      low_specificity: 'Add explicit instructions to reference specific lead data in prompts.',
      missing_context: 'Add "If information is missing, state it clearly" instruction to prompts.',
      wrong_tone: 'Add 2-3 tone examples to outreach prompts.',
      schema_invalid: 'Strengthen JSON schema instructions and add explicit field descriptions.',
      hallucination: 'Add "Only use information provided, do not make assumptions" instruction.',
      low_confidence: 'This is expected for ambiguous cases — confidence calibration is working.',
      score_out_of_range: 'Review scoring rubric weights and add scoring examples to prompts.',
    };
    recommendations.push(
      `**Top failure pattern:** "${topTag[0]}" (${topTag[1]} occurrences). ${tagAdvice[topTag[0]] ?? 'Review and refine relevant prompts.'}`,
    );
  }

  return recommendations;
}
