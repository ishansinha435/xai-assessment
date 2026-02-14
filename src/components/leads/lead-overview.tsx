"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lead, Activity } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Save, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { QualificationOutput } from "@/lib/validators/grok-schemas";

interface LeadOverviewProps {
  lead: Lead;
  latestQualification: Activity | null;
}

export function LeadOverview({ lead, latestQualification }: LeadOverviewProps) {
  const qualifyData = latestQualification
    ? (latestQualification.payload as unknown as QualificationOutput)
    : null;
  const [notes, setNotes] = useState(lead.notes || "");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleSaveNotes() {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("leads")
        .update({ notes })
        .eq("id", lead.id);

      if (error) throw error;

      toast.success("Notes saved successfully");
      router.refresh();
    } catch (error: any) {
      console.error("Error saving notes:", error);
      toast.error(error.message || "Failed to save notes");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    setIsDeleting(true);
    try {
      const { error } = await supabase.from("leads").delete().eq("id", lead.id);

      if (error) throw error;

      toast.success("Lead deleted successfully");
      router.push("/leads");
      router.refresh();
    } catch (error: any) {
      console.error("Error deleting lead:", error);
      toast.error(error.message || "Failed to delete lead");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Two Column Layout */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Lead Information */}
        <Card>
          <CardHeader>
            <CardTitle>Lead Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Name
              </label>
              <p className="text-base">{lead.full_name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Email
              </label>
              <p className="text-base">{lead.email}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Company
              </label>
              <p className="text-base">{lead.company}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Title
              </label>
              <p className="text-base">{lead.title || "—"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Source
              </label>
              <p className="text-base capitalize">{lead.source || "—"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                LinkedIn
              </label>
              {lead.linkedin_url ? (
                <p className="text-base">
                  <a
                    href={lead.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    View Profile
                  </a>
                </p>
              ) : (
                <p className="text-base">—</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Created
              </label>
              <p className="text-base">
                {new Date(lead.created_at).toLocaleDateString()}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Qualification Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Qualification Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {qualifyData ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed break-words">
                  {qualifyData.summary}
                </p>

                {qualifyData.fit_signals.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Fit Signals</h4>
                    <div className="flex flex-wrap gap-2">
                      {qualifyData.fit_signals.map((signal, i) => (
                        <Badge
                          key={i}
                          variant="secondary"
                          className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 whitespace-normal text-left"
                        >
                          {signal}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {qualifyData.risk_flags.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Risk Flags</h4>
                    <div className="flex flex-wrap gap-2">
                      {qualifyData.risk_flags.map((flag, i) => (
                        <Badge
                          key={i}
                          variant="secondary"
                          className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 whitespace-normal text-left"
                        >
                          {flag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Run the Grok Chain to see AI-generated qualification details here.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Notes - Full Width */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes about this lead..."
            className="min-h-[120px]"
          />
          <div className="flex justify-end">
            <Button onClick={handleSaveNotes} disabled={isSaving}>
              <Save className="mr-2 h-4 w-4" />
              {isSaving ? "Saving..." : "Save Notes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200 dark:border-red-900">
        <CardHeader>
          <CardTitle className="text-red-600 dark:text-red-400">
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Delete Lead</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Once you delete a lead, there is no going back. Please be
                certain.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={isDeleting}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Lead
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete
                    the lead "{lead.full_name}" and all associated data.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
