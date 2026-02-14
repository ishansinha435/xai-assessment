'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Copy, Check, AlertTriangle, Brain, BarChart3, Mail } from 'lucide-react';
import { toast } from 'sonner';
import type { Activity } from '@/types/database';
import type { QualificationOutput, ScoreOutput, OutreachOutput } from '@/lib/validators/grok-schemas';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AiOutputsProps {
  activities: Activity[];
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function AiOutputs({ activities }: AiOutputsProps) {
  // Get the latest activity for each type
  const qualifyActivity = activities.find((a) => a.type === 'grok_qualify');
  const scoreActivity = activities.find((a) => a.type === 'grok_score');
  const outreachActivity = activities.find((a) => a.type === 'grok_outreach');

  const hasAnyOutput = qualifyActivity || scoreActivity || outreachActivity;

  if (!hasAnyOutput) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12">
            <Brain className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No AI Outputs Yet</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Click &quot;Run Grok Chain&quot; to qualify, score, and generate outreach for this lead.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Degraded mode banner */}
      {activities.some((a) => a.status === 'degraded') && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span className="text-sm">
            Some AI outputs used fallback templates due to service unavailability.
          </span>
        </div>
      )}

      {/* Qualification Card */}
      {qualifyActivity && (
        <QualificationCard
          data={qualifyActivity.payload as unknown as QualificationOutput}
          activity={qualifyActivity}
        />
      )}

      {/* Score Card */}
      {scoreActivity && (
        <ScoreCard
          data={scoreActivity.payload as unknown as ScoreOutput}
          activity={scoreActivity}
        />
      )}

      {/* Outreach Card */}
      {outreachActivity && (
        <OutreachCard
          data={outreachActivity.payload as unknown as OutreachOutput}
          activity={outreachActivity}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Qualification Card
// ---------------------------------------------------------------------------

function QualificationCard({
  data,
  activity,
}: {
  data: QualificationOutput;
  activity: Activity;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <Brain className="h-5 w-5 text-blue-600" />
        <CardTitle className="text-lg">Qualification</CardTitle>
        <ActivityMeta activity={activity} />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary */}
        <div>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {data.summary}
          </p>
        </div>

        {/* Fit Signals */}
        {data.fit_signals.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">Fit Signals</h4>
            <div className="flex flex-wrap gap-2">
              {data.fit_signals.map((signal, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                >
                  {signal}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Risk Flags */}
        {data.risk_flags.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">Risk Flags</h4>
            <div className="flex flex-wrap gap-2">
              {data.risk_flags.map((flag, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                >
                  {flag}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Missing Info */}
        {data.missing_info.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">Missing Information</h4>
            <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
              {data.missing_info.map((info, i) => (
                <li key={i}>{info}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommended Next Step */}
        <div className="pt-2 border-t">
          <h4 className="text-sm font-medium mb-1">Recommended Next Step</h4>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {data.recommended_next_step}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Score Card
// ---------------------------------------------------------------------------

function ScoreCard({
  data,
  activity,
}: {
  data: ScoreOutput;
  activity: Activity;
}) {
  const scoreColor =
    data.score >= 70
      ? 'text-green-600'
      : data.score >= 40
        ? 'text-yellow-600'
        : 'text-red-600';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <BarChart3 className="h-5 w-5 text-purple-600" />
        <CardTitle className="text-lg">Score</CardTitle>
        <ActivityMeta activity={activity} />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Score + Confidence */}
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className={`text-4xl font-bold ${scoreColor}`}>{data.score}</div>
            <div className="text-xs text-gray-500">out of 100</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-700 dark:text-gray-300">
              {Math.round(data.confidence * 100)}%
            </div>
            <div className="text-xs text-gray-500">confidence</div>
          </div>
        </div>

        {/* Rationale */}
        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          {data.rationale}
        </p>

        {/* Score Breakdown Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Factor</TableHead>
                <TableHead className="text-right">Points</TableHead>
                <TableHead>Reasoning</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.score_breakdown.map((item, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{item.factor}</TableCell>
                  <TableCell className="text-right">{item.points}</TableCell>
                  <TableCell className="text-sm text-gray-600 dark:text-gray-400">
                    {item.reasoning}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Outreach Card
// ---------------------------------------------------------------------------

function OutreachCard({
  data,
  activity,
}: {
  data: OutreachOutput;
  activity: Activity;
}) {
  const [copied, setCopied] = useState<'subject' | 'body' | null>(null);

  async function handleCopy(text: string, field: 'subject' | 'body') {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(field);
      toast.success(`${field === 'subject' ? 'Subject' : 'Email body'} copied!`);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <Mail className="h-5 w-5 text-orange-600" />
        <CardTitle className="text-lg">Outreach Email</CardTitle>
        <ActivityMeta activity={activity} />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Subject */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-sm font-medium">Subject</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(data.subject, 'subject')}
            >
              {copied === 'subject' ? (
                <Check className="h-3 w-3 mr-1" />
              ) : (
                <Copy className="h-3 w-3 mr-1" />
              )}
              Copy
            </Button>
          </div>
          <p className="text-sm bg-gray-50 dark:bg-gray-900 rounded p-3 font-medium">
            {data.subject}
          </p>
        </div>

        {/* Body */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-sm font-medium">Email Body</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(data.body, 'body')}
            >
              {copied === 'body' ? (
                <Check className="h-3 w-3 mr-1" />
              ) : (
                <Copy className="h-3 w-3 mr-1" />
              )}
              Copy
            </Button>
          </div>
          <div className="text-sm bg-gray-50 dark:bg-gray-900 rounded p-4 whitespace-pre-wrap leading-relaxed">
            {data.body}
          </div>
        </div>

        {/* Personalization Bullets */}
        {data.personalization_bullets && data.personalization_bullets.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">Personalization Details</h4>
            <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
              {data.personalization_bullets.map((bullet, i) => (
                <li key={i}>{bullet}</li>
              ))}
            </ul>
          </div>
        )}

        {/* CTA Variants */}
        {data.cta_variants && data.cta_variants.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">CTA Variants</h4>
            <div className="flex flex-wrap gap-2">
              {data.cta_variants.map((cta, i) => (
                <Badge key={i} variant="outline">
                  {cta}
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
// Shared: Activity metadata (model, latency, cost)
// ---------------------------------------------------------------------------

function ActivityMeta({ activity }: { activity: Activity }) {
  return (
    <div className="ml-auto flex items-center gap-3 text-xs text-gray-500">
      {activity.model && (
        <span className="font-mono">{activity.model}</span>
      )}
      {activity.latency_ms != null && (
        <span>{(activity.latency_ms / 1000).toFixed(1)}s</span>
      )}
      {activity.tokens_in != null && activity.tokens_out != null && (
        <span>{activity.tokens_in + activity.tokens_out} tokens</span>
      )}
      {activity.status === 'degraded' && (
        <Badge variant="outline" className="text-yellow-600 border-yellow-300">
          Fallback
        </Badge>
      )}
    </div>
  );
}
