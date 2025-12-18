"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Table2, LayoutGrid, Download } from "lucide-react";
import { createClientSupabaseClient } from "@/lib/supabase/client";
import type { PipelineStage, Lead } from "@/lib/validation";
import { AddLeadDialog } from "@/components/leads/add-lead-dialog";

interface LeadsClientProps {
  initialStages: PipelineStage[];
  initialLeads: Lead[];
  companyPlan: "starter" | "pro";
}

export default function LeadsClient({
  initialStages,
  initialLeads,
  companyPlan,
}: LeadsClientProps) {
  const [view, setView] = useState<"board" | "table">("board");
  const [stages, setStages] = useState(initialStages);
  const [leads, setLeads] = useState(initialLeads);
  const [showDialog, setShowDialog] = useState(false);

  // Subscribe to realtime updates
  useEffect(() => {
    const supabase = createClientSupabaseClient();
    const channel = supabase
      .channel("leads-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "leads",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setLeads((prev) => [...prev, payload.new as Lead]);
          } else if (payload.eventType === "UPDATE") {
            setLeads((prev) =>
              prev.map((l) => (l.id === payload.new.id ? payload.new as Lead : l))
            );
          } else if (payload.eventType === "DELETE") {
            setLeads((prev) => prev.filter((l) => l.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const leadsByStage = stages.reduce((acc, stage) => {
    acc[stage.id] = leads.filter((l) => l.stage_id === stage.id);
    return acc;
  }, {} as Record<string, Lead[]>);

  const handleStageChange = async (leadId: string, newStageId: string) => {
    // Optimistic update
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, stage_id: newStageId } : l))
    );

    // Update in database
    try {
      const response = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage_id: newStageId }),
      });

      if (!response.ok) {
        // Revert on error
        setLeads(initialLeads);
      }
    } catch {
      setLeads(initialLeads);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">Leads</h1>
            <p className="mt-1 text-muted-foreground leading-relaxed">
              Manage your pipeline and track lead progress
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setView(view === "board" ? "table" : "board")}
              className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm font-medium text-card-foreground backdrop-blur-sm transition-all duration-150 hover:border-accent/30 hover:bg-accent-soft/30 hover:shadow-sm"
            >
              {view === "board" ? (
                <>
                  <Table2 className="h-4 w-4" />
                  Table
                </>
              ) : (
                <>
                  <LayoutGrid className="h-4 w-4" />
                  Board
                </>
              )}
            </button>
            {companyPlan === "pro" && (
              <a
                href="/api/leads/export"
                download
                className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm font-medium text-card-foreground backdrop-blur-sm transition-all duration-150 hover:border-accent/30 hover:bg-accent-soft/30 hover:shadow-sm"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </a>
            )}
            <button
              onClick={() => setShowDialog(true)}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
              Add Lead
            </button>
          </div>
        </div>
      </div>

      {view === "board" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((stage) => {
            const stageLeads = leadsByStage[stage.id] || [];
            const stageValue = stageLeads.reduce((sum, l) => sum + (l.value_eur || 0), 0);
            return (
              <div
                key={stage.id}
                className="group min-w-[300px] rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md"
              >
                <div className="border-b border-border/50 p-4">
                  <h3 className="font-semibold tracking-tight text-card-foreground">
                    {stage.name}
                  </h3>
                  <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
                    <span>{stageLeads.length} leads</span>
                    {stageValue > 0 && (
                      <span className="font-medium text-card-foreground">
                        €{stageValue.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-2 p-4">
                  {stageLeads.map((lead) => {
                    const scoreColor =
                      lead.score >= 70
                        ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                        : lead.score >= 40
                        ? "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30"
                        : "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
                    return (
                      <div
                        key={lead.id}
                        draggable
                        onDragEnd={(e) => {
                          const targetStage = stages.find(
                            (s) =>
                              e.currentTarget.getBoundingClientRect().left <
                              s.position * 300
                          );
                          if (targetStage && targetStage.id !== lead.stage_id) {
                            handleStageChange(lead.id, targetStage.id);
                          }
                        }}
                        className="group/item cursor-move rounded-lg border border-border/50 bg-background/50 p-3 transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft/30 hover:shadow-sm hover:-translate-y-0.5"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-card-foreground">
                              {lead.name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {lead.company_name}
                            </p>
                            <p className="mt-1 text-sm font-medium text-card-foreground">
                              €{lead.value_eur?.toLocaleString() || "0"}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-medium backdrop-blur-sm transition-all ${scoreColor}`}
                          >
                            {lead.score}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Stage
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Value
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Source
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Last Contacted
                  </th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => {
                  const stage = stages.find((s) => s.id === lead.stage_id);
                  const scoreColor =
                    lead.score >= 70
                      ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                      : lead.score >= 40
                      ? "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30"
                      : "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
                  return (
                    <tr
                      key={lead.id}
                      className="border-b border-border/30 transition-all duration-150 hover:bg-accent-soft/30"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-card-foreground">
                        {lead.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {lead.company_name}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {lead.email}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {stage?.name || "Unknown"}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-card-foreground">
                        €{lead.value_eur?.toLocaleString() || "0"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm ${scoreColor}`}
                        >
                          {lead.score}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {lead.source}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {lead.last_contacted_at
                          ? new Date(lead.last_contacted_at).toLocaleDateString()
                          : "Never"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showDialog && (
        <AddLeadDialog
          stages={stages}
          onClose={() => setShowDialog(false)}
          onSuccess={() => {
            // Refresh leads after creation
            window.location.reload();
          }}
        />
      )}

      {companyPlan !== "pro" && (
        <div className="rounded-lg border border-border bg-muted/50 p-4 text-center text-sm text-muted-foreground">
          <p>
            Upgrade to Pro to unlock CSV export and advanced features.{" "}
            <Link href="/dashboard/settings" className="font-medium text-primary hover:underline">
              Upgrade now
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

