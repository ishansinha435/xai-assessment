'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FlaskConical,
  Play,
  Loader2,
  Database,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Lightbulb,
} from 'lucide-react';
import { toast } from 'sonner';
import { seedTestCases, runEvaluation } from '@/app/(dashboard)/eval/actions';
import { aggregateMetrics, generateRecommendations, type AggregatedMetrics } from '@/lib/eval/scoring';
import { GROK_MODELS, type GrokModel } from '@/lib/grok/types';
import type { EvalCase, EvalResult } from '@/types/database';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface EvalDashboardProps {
  initialCases: EvalCase[];
  initialResults: EvalResult[];
}

interface EvalScores {
  accuracy: number;
  relevance: number;
  concept_coverage: number;
}

// ---------------------------------------------------------------------------
// Category badge colors
// ---------------------------------------------------------------------------

const CATEGORY_COLORS: Record<string, string> = {
  qualification: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  outreach: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  edge_case: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  ambiguity: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
};

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function EvalDashboard({ initialCases, initialResults }: EvalDashboardProps) {
  const [isSeeding, setIsSeeding] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedModels, setSelectedModels] = useState<GrokModel[]>([...GROK_MODELS]);
  const [sortField, setSortField] = useState<'relevance' | 'latency' | 'cost'>('relevance');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const router = useRouter();

  const hasCases = initialCases.length > 0;
  const hasResults = initialResults.length > 0;

  // Build results with case info
  const resultsWithCase = initialResults.map((result) => {
    const testCase = initialCases.find((c) => c.id === result.case_id);
    return { ...result, caseName: testCase?.name ?? 'Unknown', caseCategory: testCase?.category ?? 'unknown' };
  });

  // Sort results
  const sortedResults = [...resultsWithCase].sort((a, b) => {
    const aScores = a.scores as unknown as EvalScores;
    const bScores = b.scores as unknown as EvalScores;
    let cmp = 0;
    switch (sortField) {
      case 'relevance':
        cmp = (aScores.relevance ?? 0) - (bScores.relevance ?? 0);
        break;
      case 'latency':
        cmp = (a.latency_ms ?? 0) - (b.latency_ms ?? 0);
        break;
      case 'cost':
        cmp = Number(a.cost_est_usd ?? 0) - Number(b.cost_est_usd ?? 0);
        break;
    }
    return sortDir === 'asc' ? cmp : -cmp;
  });

  // Aggregate metrics for recommendations
  const metricsData = initialResults.map((r) => {
    const scores = r.scores as unknown as EvalScores;
    return {
      model: r.model,
      scores,
      latencyMs: r.latency_ms ?? 0,
      tokens: (r.tokens_in ?? 0) + (r.tokens_out ?? 0),
      costUsd: Number(r.cost_est_usd ?? 0),
      failureTags: r.failure_tags ?? [],
    };
  });
  const aggregated = aggregateMetrics(metricsData);
  const recommendations = hasResults ? generateRecommendations(aggregated) : [];

  // Handlers
  async function handleSeed() {
    setIsSeeding(true);
    try {
      const result = await seedTestCases();
      if (result.success) {
        toast.success(`${result.count} test cases seeded`);
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to seed');
      }
    } catch {
      toast.error('Failed to seed test cases');
    } finally {
      setIsSeeding(false);
    }
  }

  async function handleRun() {
    if (selectedModels.length === 0) {
      toast.error('Select at least one model');
      return;
    }
    setIsRunning(true);
    try {
      const result = await runEvaluation(selectedModels);
      if (result.success) {
        toast.success(`Evaluation complete — ${result.resultsCount} results`);
        router.refresh();
      } else {
        toast.error(result.error || 'Evaluation failed');
      }
    } catch {
      toast.error('Evaluation failed');
    } finally {
      setIsRunning(false);
    }
  }

  function toggleModel(model: GrokModel) {
    setSelectedModels((prev) =>
      prev.includes(model) ? prev.filter((m) => m !== model) : [...prev, model],
    );
  }

  function toggleSort(field: typeof sortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  }

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return null;
    return sortDir === 'desc' ? (
      <ChevronDown className="inline h-3 w-3 ml-1" />
    ) : (
      <ChevronUp className="inline h-3 w-3 ml-1" />
    );
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              {/* Seed Button */}
              <Button
                variant="outline"
                onClick={handleSeed}
                disabled={isSeeding || isRunning}
              >
                {isSeeding ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Database className="mr-2 h-4 w-4" />
                )}
                {hasCases ? `${initialCases.length} Test Cases` : 'Seed Test Cases'}
              </Button>

              {/* Model Selection */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">Models:</span>
                {GROK_MODELS.map((model) => (
                  <Button
                    key={model}
                    variant={selectedModels.includes(model) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleModel(model)}
                    disabled={isRunning}
                  >
                    {model}
                  </Button>
                ))}
              </div>
            </div>

            {/* Run Button */}
            <Button
              onClick={handleRun}
              disabled={isRunning || !hasCases || selectedModels.length === 0}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isRunning ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Running Evaluation…
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Run Evaluation
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Test Cases Table (if no results yet) */}
      {hasCases && !hasResults && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5" />
              Test Dataset ({initialCases.length} cases)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Task</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {initialCases.map((tc) => {
                    const expected = tc.expected as Record<string, unknown>;
                    return (
                      <TableRow key={tc.id}>
                        <TableCell className="font-medium">{tc.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={CATEGORY_COLORS[tc.category] ?? ''}>
                            {tc.category.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize">
                          {(expected.task as string) ?? '—'}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500 max-w-xs truncate">
                          {tc.notes}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Aggregated Model Comparison */}
      {hasResults && aggregated.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {aggregated.map((m) => (
            <ModelSummaryCard key={m.model} metrics={m} />
          ))}
        </div>
      )}

      {/* Results Table */}
      {hasResults && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5" />
              Evaluation Results ({sortedResults.length} results)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Filter by model */}
            <div className="mb-4">
              <Select
                value="all"
                onValueChange={() => {/* could add model filter */}}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Models" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Models</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead className="text-center">Schema</TableHead>
                    <TableHead
                      className="cursor-pointer text-center"
                      onClick={() => toggleSort('relevance')}
                    >
                      Relevance <SortIcon field="relevance" />
                    </TableHead>
                    <TableHead
                      className="cursor-pointer text-right"
                      onClick={() => toggleSort('latency')}
                    >
                      Latency <SortIcon field="latency" />
                    </TableHead>
                    <TableHead className="text-right">Tokens</TableHead>
                    <TableHead
                      className="cursor-pointer text-right"
                      onClick={() => toggleSort('cost')}
                    >
                      Cost <SortIcon field="cost" />
                    </TableHead>
                    <TableHead>Failure Tags</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedResults.map((r) => {
                    const scores = r.scores as unknown as EvalScores;
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium whitespace-nowrap">
                          {r.caseName}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={`text-xs ${CATEGORY_COLORS[r.caseCategory] ?? ''}`}
                          >
                            {r.caseCategory.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {r.model}
                        </TableCell>
                        <TableCell className="text-center">
                          {scores.accuracy === 1 ? (
                            <Check className="h-4 w-4 text-green-600 mx-auto" />
                          ) : (
                            <X className="h-4 w-4 text-red-600 mx-auto" />
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <RelevanceBadge score={scores.relevance} />
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {r.latency_ms ? `${r.latency_ms}ms` : '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          {r.tokens_in != null && r.tokens_out != null
                            ? r.tokens_in + r.tokens_out
                            : '—'}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {r.cost_est_usd
                            ? `$${Number(r.cost_est_usd).toFixed(4)}`
                            : '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {r.failure_tags && r.failure_tags.length > 0
                              ? r.failure_tags.map((tag, i) => (
                                  <Badge
                                    key={i}
                                    variant="secondary"
                                    className="text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                                  >
                                    {tag.replace('_', ' ')}
                                  </Badge>
                                ))
                              : <span className="text-gray-400 text-sm">—</span>}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {hasResults && recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-yellow-600" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((rec, i) => (
                <div key={i} className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  <span dangerouslySetInnerHTML={{ __html: rec.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!hasCases && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <FlaskConical className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Test Cases</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Seed the default 12 test cases to get started with model evaluation.
              </p>
              <Button onClick={handleSeed} disabled={isSeeding}>
                {isSeeding ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Database className="mr-2 h-4 w-4" />
                )}
                Seed Test Cases
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Model Summary Card
// ---------------------------------------------------------------------------

function ModelSummaryCard({ metrics }: { metrics: AggregatedMetrics }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-mono">{metrics.model}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-gray-500">Avg Relevance</span>
            <p className="font-semibold text-lg">{metrics.avgRelevance}/5</p>
          </div>
          <div>
            <span className="text-gray-500">Schema Pass</span>
            <p className="font-semibold text-lg">{metrics.schemaPassRate}%</p>
          </div>
          <div>
            <span className="text-gray-500">Avg Latency</span>
            <p className="font-semibold">{metrics.avgLatencyMs}ms</p>
          </div>
          <div>
            <span className="text-gray-500">Avg Cost</span>
            <p className="font-semibold">${metrics.avgCostUsd.toFixed(4)}</p>
          </div>
          <div>
            <span className="text-gray-500">Avg Tokens</span>
            <p className="font-semibold">{metrics.avgTokens}</p>
          </div>
          <div>
            <span className="text-gray-500">Cases</span>
            <p className="font-semibold">{metrics.totalCases}</p>
          </div>
        </div>
        {metrics.topFailureTags.length > 0 && (
          <div className="mt-3 pt-3 border-t">
            <span className="text-xs text-gray-500">Top failures:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {metrics.topFailureTags.map((t) => (
                <Badge
                  key={t.tag}
                  variant="secondary"
                  className="text-xs bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                >
                  {t.tag.replace('_', ' ')} ({t.count})
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Relevance Badge
// ---------------------------------------------------------------------------

function RelevanceBadge({ score }: { score: number }) {
  const color =
    score >= 4
      ? 'bg-green-100 text-green-800'
      : score >= 3
        ? 'bg-yellow-100 text-yellow-800'
        : 'bg-red-100 text-red-800';

  return (
    <Badge variant="secondary" className={`text-xs ${color}`}>
      {score}/5
    </Badge>
  );
}
