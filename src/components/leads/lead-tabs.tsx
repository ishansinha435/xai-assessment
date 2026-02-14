"use client";

import { Lead, Activity } from "@/types/database";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LeadOverview } from "@/components/leads/lead-overview";
import { AiOutputs } from "@/components/leads/ai-outputs";
import { Card, CardContent } from "@/components/ui/card";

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
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>

      {/* Overview Tab */}
      <TabsContent value="overview">
        <LeadOverview lead={lead} latestQualification={latestQualify ?? null} />
      </TabsContent>

      {/* AI Outputs Tab */}
      <TabsContent value="ai-outputs">
        <AiOutputs activities={aiActivities} />
      </TabsContent>

      {/* Activity Tab (Placeholder for Milestone 5) */}
      <TabsContent value="activity">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <h3 className="text-lg font-semibold mb-2">Activity Timeline</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Activity log will appear here in Milestone 5.
              </p>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
