"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lead, LEAD_STAGES } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ExternalLink, Zap, Mail, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { runLeadQualification, generateOutreach, changeLeadStage } from "@/app/(dashboard)/leads/[id]/actions";
import { getSelectedModel } from "@/lib/settings";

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
  const [isRunningChain, setIsRunningChain] = useState(false);
  const [isGeneratingOutreach, setIsGeneratingOutreach] = useState(false);
  const router = useRouter();

  async function handleStageChange(newStage: string) {
    if (newStage === stage) return;
    setIsUpdating(true);
    try {
      const result = await changeLeadStage(lead.id, newStage);
      if (!result.success) throw new Error(result.error);

      setStage(newStage);
      toast.success(`Stage changed to ${newStage.replace("_", " ")}`);
      router.refresh();
    } catch (error: any) {
      console.error("Error updating stage:", error);
      toast.error(error.message || "Failed to update stage");
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleRunChain() {
    setIsRunningChain(true);
    try {
      const model = getSelectedModel();
      const result = await runLeadQualification(lead.id, model);
      if (result.success) {
        if (result.isDegraded) {
          toast.warning("Chain completed with some fallback outputs (AI partially unavailable)");
        } else {
          toast.success(`Chain complete — Score: ${result.score.score}/100`);
        }
        router.refresh();
      } else {
        toast.error(result.error || "Failed to run qualification chain");
      }
    } catch (error: any) {
      console.error("Error running chain:", error);
      toast.error("Failed to run qualification chain");
    } finally {
      setIsRunningChain(false);
    }
  }

  async function handleGenerateOutreach() {
    setIsGeneratingOutreach(true);
    try {
      const model = getSelectedModel();
      const result = await generateOutreach(lead.id, model);
      if (result.success) {
        toast.success("Outreach email generated!");
        router.refresh();
      } else {
        toast.error(result.error || "Failed to generate outreach");
      }
    } catch (error: any) {
      console.error("Error generating outreach:", error);
      toast.error("Failed to generate outreach");
    } finally {
      setIsGeneratingOutreach(false);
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

          {/* Actions + Stage + Score */}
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

            {/* Run Grok Chain Button */}
            <Button
              onClick={handleRunChain}
              disabled={isRunningChain || isGeneratingOutreach}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {isRunningChain ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Running…
                </>
              ) : (
                <>
                  <Zap className="mr-2 h-4 w-4" />
                  Run Grok Chain
                </>
              )}
            </Button>

            {/* Generate Outreach Button */}
            <Button
              variant="outline"
              onClick={handleGenerateOutreach}
              disabled={isRunningChain || isGeneratingOutreach}
            >
              {isGeneratingOutreach ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating…
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Generate Outreach
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
