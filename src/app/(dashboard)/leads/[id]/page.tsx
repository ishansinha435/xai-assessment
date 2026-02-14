import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LeadHeader } from "@/components/leads/lead-header";
import { LeadTabs } from "@/components/leads/lead-tabs";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // Fetch lead data
  const { data: lead, error } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !lead) {
    notFound();
  }

  // Fetch activities for this lead (most recent first)
  const { data: activities } = await supabase
    .from("activities")
    .select("*")
    .eq("lead_id", id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link href="/leads">
        <Button variant="ghost" size="sm">
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back to Leads
        </Button>
      </Link>

      {/* Lead Header */}
      <LeadHeader lead={lead} />

      {/* Lead Tabs */}
      <LeadTabs lead={lead} activities={activities ?? []} />
    </div>
  );
}
