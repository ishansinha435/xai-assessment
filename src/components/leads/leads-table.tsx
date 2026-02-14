"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Lead, LEAD_STAGES } from "@/types/database";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Eye, Search } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface LeadsTableProps {
  initialLeads: Lead[];
}

const STAGE_COLORS: Record<string, string> = {
  new: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100",
  qualified: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100",
  outreach: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100",
  meeting: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100",
  closed_won: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100",
  closed_lost: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100",
};

const SCORE_COLORS = (score: number | null) => {
  if (!score) return "";
  if (score >= 80) return "text-green-600 font-semibold";
  if (score >= 50) return "text-yellow-600 font-semibold";
  return "text-red-600 font-semibold";
};

export function LeadsTable({ initialLeads }: LeadsTableProps) {
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");

  // Client-side filtering
  const filteredLeads = useMemo(() => {
    return initialLeads.filter((lead) => {
      // Search filter
      const searchLower = search.toLowerCase();
      const matchesSearch =
        lead.full_name.toLowerCase().includes(searchLower) ||
        lead.company.toLowerCase().includes(searchLower) ||
        lead.title?.toLowerCase().includes(searchLower) ||
        lead.email.toLowerCase().includes(searchLower);

      // Stage filter
      const matchesStage =
        stageFilter === "all" || lead.stage === stageFilter;

      return matchesSearch && matchesStage;
    });
  }, [initialLeads, search, stageFilter]);

  // Empty state
  if (initialLeads.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 p-12 text-center">
        <h3 className="text-lg font-semibold mb-2">No leads yet</h3>
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Get started by adding your first lead.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter Bar */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by name, company, or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Stages" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stages</SelectItem>
            {LEAD_STAGES.map((stage) => (
              <SelectItem key={stage} value={stage}>
                {stage.replace("_", " ").charAt(0).toUpperCase() +
                  stage.replace("_", " ").slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white dark:bg-gray-900">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[22%] py-3">Lead</TableHead>
              <TableHead className="w-[14%] py-3">Company</TableHead>
              <TableHead className="w-[18%] py-3">Title</TableHead>
              <TableHead className="w-[12%] py-3">Stage</TableHead>
              <TableHead className="w-[8%] py-3 text-center">Score</TableHead>
              <TableHead className="w-[16%] py-3">Last Updated</TableHead>
              <TableHead className="w-[10%] py-3 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLeads.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-gray-500">
                  No leads found matching your search.
                </TableCell>
              </TableRow>
            ) : (
              filteredLeads.map((lead) => (
                <TableRow key={lead.id} className="h-16">
                  <TableCell>
                    <div>
                      <div className="font-medium">{lead.full_name}</div>
                      <div className="text-sm text-gray-500">{lead.email}</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-700 dark:text-gray-300">{lead.company}</TableCell>
                  <TableCell className="text-gray-700 dark:text-gray-300">{lead.title || "—"}</TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={STAGE_COLORS[lead.stage]}
                    >
                      {lead.stage.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {lead.score ? (
                      <span className={`text-lg ${SCORE_COLORS(lead.score)}`}>
                        {lead.score}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {formatDistanceToNow(new Date(lead.updated_at), {
                      addSuffix: true,
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/leads/${lead.id}`}>
                      <Button variant="ghost" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Results count */}
      <div className="text-sm text-gray-600 dark:text-gray-400">
        Showing {filteredLeads.length} of {initialLeads.length} leads
      </div>
    </div>
  );
}
