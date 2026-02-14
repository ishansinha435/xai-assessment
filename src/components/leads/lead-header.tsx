"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lead, LEAD_STAGES } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface LeadHeaderProps {
  lead: Lead;
}

const SCORE_COLORS = (score: number | null) => {
  if (!score) return "bg-gray-100 text-gray-800";
  if (score >= 80) return "bg-green-100 text-green-800";
  if (score >= 50) return "bg-yellow-100 text-yellow-800";
  return "bg-red-100 text-red-800";
};

export function LeadHeader({ lead }: LeadHeaderProps) {
  const [stage, setStage] = useState(lead.stage);
  const [isUpdating, setIsUpdating] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleStageChange(newStage: string) {
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from("leads")
        .update({ stage: newStage })
        .eq("id", lead.id);

      if (error) throw error;

      setStage(newStage);
      toast.success("Stage updated successfully");
      router.refresh();
    } catch (error: any) {
      console.error("Error updating stage:", error);
      toast.error(error.message || "Failed to update stage");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          {/* Lead Info */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">{lead.full_name}</h1>
            <p className="text-gray-600 dark:text-gray-400">
              {lead.title ? `${lead.title} at ` : ""}
              {lead.company}
            </p>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-gray-600 dark:text-gray-400">
                {lead.email}
              </span>
              {lead.linkedin_url && (
                <a
                  href={lead.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline flex items-center gap-1"
                >
                  LinkedIn
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            {lead.source && (
              <Badge variant="outline" className="capitalize">
                {lead.source}
              </Badge>
            )}
          </div>

          {/* Stage & Score */}
          <div className="flex items-center gap-4">
            {/* Stage Selector */}
            <div className="space-y-1">
              <label className="text-sm text-gray-600 dark:text-gray-400">
                Stage
              </label>
              <Select
                value={stage}
                onValueChange={handleStageChange}
                disabled={isUpdating}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_STAGES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s.replace("_", " ").charAt(0).toUpperCase() +
                        s.replace("_", " ").slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Score Badge */}
            <div className="space-y-1">
              <label className="text-sm text-gray-600 dark:text-gray-400">
                Score
              </label>
              <div>
                {lead.score ? (
                  <Badge
                    className={`text-2xl font-bold px-4 py-2 ${SCORE_COLORS(
                      lead.score
                    )}`}
                  >
                    {lead.score}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-2xl px-4 py-2">
                    —
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
