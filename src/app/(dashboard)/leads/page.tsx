import { createClient } from "@/lib/supabase/server";
import { LeadsTable } from "@/components/leads/leads-table";
import { AddLeadDialog } from "@/components/leads/add-lead-dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default async function LeadsPage() {
  const supabase = await createClient();

  // Fetch leads for the authenticated user
  const { data: leads, error } = await supabase
    .from("leads")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error fetching leads:", error);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Leads</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Qualify, score, and generate outreach with Grok
          </p>
        </div>
        <AddLeadDialog>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Lead
          </Button>
        </AddLeadDialog>
      </div>

      {/* Leads Table */}
      <LeadsTable initialLeads={leads || []} />
    </div>
  );
}
