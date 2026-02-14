"use client";

import { Lead, Activity } from "@/types/database";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LeadOverview } from "@/components/leads/lead-overview";
import { AiOutputs } from "@/components/leads/ai-outputs";
import { ActivityTimeline } from "@/components/leads/activity-timeline";

interface LeadTabsProps {
  lead: Lead;
  activities: Activity[];
}

export function LeadTabs({ lead, activities }: LeadTabsProps) {
  // Separate AI-related activities for the AI Outputs tab
  const aiActivities = activities.filter((a) =>
    ['grok_qualify', 'grok_score', 'grok_outreach'].includes(a.type)
  );

  // Get latest qualification data for the Overview tab
  const latestQualify = activities.find((a) => a.type === 'grok_qualify');

  return (
    <Tabs defaultValue="overview" className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="ai-outputs">
          AI Outputs
          {aiActivities.length > 0 && (
            <span className="ml-1.5 inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900 px-2 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-200">
              {aiActivities.length}
            </span>
          )}
        </TabsTrigger>
        <TabsTrigger value="activity">
          Activity
          {activities.length > 0 && (
            <span className="ml-1.5 inline-flex items-center rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs font-medium text-gray-700 dark:text-gray-200">
              {activities.length}
            </span>
          )}
        </TabsTrigger>
      </TabsList>

      {/* Overview Tab */}
      <TabsContent value="overview">
        <LeadOverview lead={lead} latestQualification={latestQualify ?? null} />
      </TabsContent>

      {/* AI Outputs Tab */}
      <TabsContent value="ai-outputs">
        <AiOutputs activities={aiActivities} />
      </TabsContent>

      {/* Activity Timeline Tab */}
      <TabsContent value="activity">
        <ActivityTimeline activities={activities} />
      </TabsContent>
    </Tabs>
  );
}
