"use client";

import { Lead } from "@/types/database";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LeadOverview } from "@/components/leads/lead-overview";
import { Card, CardContent } from "@/components/ui/card";

interface LeadTabsProps {
  lead: Lead;
}

export function LeadTabs({ lead }: LeadTabsProps) {
  return (
    <Tabs defaultValue="overview" className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="ai-outputs">AI Outputs</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>

      {/* Overview Tab */}
      <TabsContent value="overview">
        <LeadOverview lead={lead} />
      </TabsContent>

      {/* AI Outputs Tab (Placeholder for Milestone 4) */}
      <TabsContent value="ai-outputs">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <h3 className="text-lg font-semibold mb-2">AI Outputs</h3>
              <p className="text-gray-600 dark:text-gray-400">
                AI-powered qualification, scoring, and outreach generation will
                appear here in Milestone 4.
              </p>
            </div>
          </CardContent>
        </Card>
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
