'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Brain,
  BarChart3,
  Mail,
  ArrowRightLeft,
  UserPlus,
  AlertTriangle,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  StickyNote,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { Activity } from '@/types/database';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ActivityTimelineProps {
  activities: Activity[];
}

// ---------------------------------------------------------------------------
// Activity type config: icon, label, color
// ---------------------------------------------------------------------------

const ACTIVITY_CONFIG: Record<
  string,
  { icon: React.ElementType; label: string; color: string }
> = {
  lead_created: {
    icon: UserPlus,
    label: 'Lead Created',
    color: 'text-blue-600 bg-blue-100 dark:bg-blue-900 dark:text-blue-300',
  },
  stage_changed: {
    icon: ArrowRightLeft,
    label: 'Stage Changed',
    color: 'text-purple-600 bg-purple-100 dark:bg-purple-900 dark:text-purple-300',
  },
  note_added: {
    icon: StickyNote,
    label: 'Note Added',
    color: 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-300',
  },
  grok_qualify: {
    icon: Brain,
    label: 'AI Qualification',
    color: 'text-blue-600 bg-blue-100 dark:bg-blue-900 dark:text-blue-300',
  },
  grok_score: {
    icon: BarChart3,
    label: 'AI Scoring',
    color: 'text-purple-600 bg-purple-100 dark:bg-purple-900 dark:text-purple-300',
  },
  grok_outreach: {
    icon: Mail,
    label: 'AI Outreach',
    color: 'text-orange-600 bg-orange-100 dark:bg-orange-900 dark:text-orange-300',
  },
  eval_run: {
    icon: FlaskConical,
    label: 'Evaluation Run',
    color: 'text-green-600 bg-green-100 dark:bg-green-900 dark:text-green-300',
  },
  degraded_mode: {
    icon: AlertTriangle,
    label: 'Degraded Mode',
    color: 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-300',
  },
};

const STATUS_STYLES: Record<string, string> = {
  success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  degraded: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
};

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  if (activities.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12">
            <History className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Activity Yet</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Activities will appear here as you interact with this lead.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Activity Timeline
          <span className="text-sm font-normal text-gray-500">
            ({activities.length} events)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-5 top-0 bottom-0 w-px bg-gray-200 dark:bg-gray-700" />

          <div className="space-y-0">
            {activities.map((activity, index) => (
              <ActivityItem
                key={activity.id}
                activity={activity}
                isLast={index === activities.length - 1}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Single activity item
// ---------------------------------------------------------------------------

function ActivityItem({
  activity,
  isLast,
}: {
  activity: Activity;
  isLast: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const config = ACTIVITY_CONFIG[activity.type] ?? {
    icon: Clock,
    label: activity.type,
    color: 'text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-300',
  };
  const Icon = config.icon;

  return (
    <div className={`relative flex gap-4 ${isLast ? '' : 'pb-6'}`}>
      {/* Icon circle */}
      <div
        className={`relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${config.color}`}
      >
        <Icon className="h-4 w-4" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">{config.label}</span>
            <Badge
              variant="secondary"
              className={`text-xs ${STATUS_STYLES[activity.status] ?? ''}`}
            >
              {activity.status}
            </Badge>
          </div>
          <span className="text-xs text-gray-500 flex-shrink-0">
            {formatDistanceToNow(new Date(activity.created_at), {
              addSuffix: true,
            })}
          </span>
        </div>

        {/* Summary line */}
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          {getActivitySummary(activity)}
        </p>

        {/* Metadata (model, latency, tokens) */}
        {(activity.model || activity.latency_ms != null) && (
          <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
            {activity.model && (
              <span className="font-mono">{activity.model}</span>
            )}
            {activity.latency_ms != null && (
              <span>{(activity.latency_ms / 1000).toFixed(1)}s</span>
            )}
            {activity.tokens_in != null && activity.tokens_out != null && (
              <span>
                {activity.tokens_in + activity.tokens_out} tokens
              </span>
            )}
            {activity.cost_est_usd != null && Number(activity.cost_est_usd) > 0 && (
              <span>${Number(activity.cost_est_usd).toFixed(4)}</span>
            )}
          </div>
        )}

        {/* Expand/collapse payload */}
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 h-7 text-xs text-gray-500 hover:text-gray-700 px-0"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="h-3 w-3 mr-1" />
              Hide details
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3 mr-1" />
              Show details
            </>
          )}
        </Button>

        {isExpanded && (
          <div className="mt-2 rounded-md bg-gray-50 dark:bg-gray-900 border p-3 overflow-auto max-h-80">
            <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
              {JSON.stringify(activity.payload, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Helper: generate a human-readable summary from the activity payload
// ---------------------------------------------------------------------------

function getActivitySummary(activity: Activity): string {
  const payload = activity.payload as Record<string, unknown> | null;

  switch (activity.type) {
    case 'lead_created':
      return 'Lead was added to the pipeline.';

    case 'stage_changed': {
      const prev = (payload?.previous_stage as string) ?? 'unknown';
      const next = (payload?.new_stage as string) ?? 'unknown';
      return `Stage changed from "${formatStage(prev)}" to "${formatStage(next)}"`;
    }

    case 'note_added': {
      const note = (payload?.note as string) ?? '';
      const preview = note.length > 80 ? note.slice(0, 80) + '…' : note;
      return preview || 'Note updated.';
    }

    case 'grok_qualify': {
      const summary = payload?.summary as string | undefined;
      if (summary) {
        return summary.length > 120 ? summary.slice(0, 120) + '…' : summary;
      }
      return 'Lead qualification analysis completed.';
    }

    case 'grok_score': {
      const score = payload?.score as number | undefined;
      const confidence = payload?.confidence as number | undefined;
      if (score != null) {
        return `Lead scored ${score}/100${confidence != null ? ` (${Math.round(confidence * 100)}% confidence)` : ''}`;
      }
      return 'Lead scoring completed.';
    }

    case 'grok_outreach': {
      const subject = payload?.subject as string | undefined;
      if (subject) {
        return `Outreach email generated: "${subject}"`;
      }
      return 'Outreach email drafted.';
    }

    case 'degraded_mode':
      return 'One or more AI steps used fallback templates due to service unavailability.';

    case 'eval_run':
      return 'Evaluation run completed.';

    default:
      return `Activity: ${activity.type}`;
  }
}

function formatStage(stage: string): string {
  return stage
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
