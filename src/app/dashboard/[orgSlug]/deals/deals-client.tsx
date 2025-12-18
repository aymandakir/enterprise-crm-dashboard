"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState, useEffect } from "react";
import { Plus, Table2, LayoutGrid, Download, Search, Filter } from "lucide-react";
import { createClientSupabaseClient } from "@/lib/supabase/client";
import type { Deal, PipelineStage } from "@/lib/validation/v2";
import { AddDealDialog } from "@/components/deals/add-deal-dialog";

interface DealsClientProps {
  initialStages: PipelineStage[];
  initialDeals: Deal[];
  organizationId: string;
  organizationPlan: string;
}

export default function DealsClient({
  initialStages,
  initialDeals,
  organizationId,
  organizationPlan,
}: DealsClientProps) {
  const [view, setView] = useState<"board" | "table">("board");
  const [stages, setStages] = useState(initialStages);
  const [deals, setDeals] = useState(initialDeals);
  const [showDialog, setShowDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStage, setFilterStage] = useState<string>("all");
  const [filterOwner, setFilterOwner] = useState<string>("all");

  // Subscribe to realtime updates
  useEffect(() => {
    const supabase = createClientSupabaseClient();
    const channel = supabase
      .channel("deals-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "deals",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setDeals((prev) => [...prev, payload.new as Deal]);
          } else if (payload.eventType === "UPDATE") {
            setDeals((prev) =>
              prev.map((d) => (d.id === payload.new.id ? payload.new as Deal : d))
            );
          } else if (payload.eventType === "DELETE") {
            setDeals((prev) => prev.filter((d) => d.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId]);

  // Filter deals
  const filteredDeals = deals.filter((deal) => {
    if (searchQuery && !deal.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (filterStage !== "all" && deal.stage_id !== filterStage) {
      return false;
    }
    if (filterOwner !== "all" && deal.owner_id !== filterOwner) {
      return false;
    }
    return true;
  });

  const dealsByStage = stages.reduce((acc, stage) => {
    acc[stage.id] = filteredDeals.filter((d) => d.stage_id === stage.id);
    return acc;
  }, {} as Record<string, Deal[]>);

  const handleStageChange = async (dealId: string, newStageId: string) => {
    // Optimistic update
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, stage_id: newStageId } : d))
    );

    // Update in database
    try {
      const response = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage_id: newStageId }),
      });

      if (!response.ok) {
        // Revert on error
        setDeals(initialDeals);
      }
    } catch (error) {
      setDeals(initialDeals);
    }
  };

  const uniqueOwners = Array.from(
    new Set(deals.map((d) => d.owner_id).filter((id): id is string => Boolean(id)))
  );

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">
              Deals
            </h1>
            <p className="mt-1 text-muted-foreground leading-relaxed">
              Manage your sales pipeline and track deal progress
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
            {organizationPlan !== "free" && (
              <a
                href={`/api/deals/export?org=${organizationId}`}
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
              Add Deal
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search deals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-border/50 bg-background/50 pl-10 pr-4 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 hover:border-accent/30 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="all">All Stages</option>
            {stages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.name}
              </option>
            ))}
          </select>
          {uniqueOwners.length > 0 && (
            <select
              value={filterOwner}
              onChange={(e) => setFilterOwner(e.target.value)}
              className="rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 hover:border-accent/30 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="all">All Owners</option>
              {uniqueOwners.map((ownerId) => (
                <option key={ownerId} value={ownerId}>
                  Owner {ownerId.substring(0, 8)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {view === "board" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((stage) => {
            const stageDeals = dealsByStage[stage.id] || [];
            const stageValue = stageDeals.reduce(
              (sum, d) => sum + (d.value || 0),
              0
            );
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
                    <span>{stageDeals.length} deals</span>
                    {stageValue > 0 && (
                      <span className="font-medium text-card-foreground">
                        €{stageValue.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-2 p-4">
                  {stageDeals.map((deal) => {
                    const scoreColor =
                      (deal.score || 0) >= 70
                        ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                        : (deal.score || 0) >= 40
                        ? "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30"
                        : "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
                    return (
                      <div
                        key={deal.id}
                        draggable
                        onDragEnd={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const targetStage = stages.find((s) => {
                            const stageRect = document
                              .querySelector(`[data-stage-id="${s.id}"]`)
                              ?.getBoundingClientRect();
                            return (
                              stageRect &&
                              rect.left < stageRect.right &&
                              rect.left > stageRect.left
                            );
                          });
                          if (targetStage && targetStage.id !== deal.stage_id) {
                            handleStageChange(deal.id, targetStage.id);
                          }
                        }}
                        className="group/item cursor-move rounded-lg border border-border/50 bg-background/50 p-3 transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft/30 hover:shadow-sm hover:-translate-y-0.5"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-card-foreground">
                              {deal.name}
                            </p>
                            <p className="mt-1 text-sm font-medium text-card-foreground">
                              €{(deal.value || 0).toLocaleString()}
                            </p>
                            {deal.last_activity_at && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {new Date(deal.last_activity_at).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-medium backdrop-blur-sm transition-all ${scoreColor}`}
                          >
                            {deal.score || 50}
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
                    Stage
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Value
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                    Last Activity
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredDeals.map((deal) => {
                  const stage = stages.find((s) => s.id === deal.stage_id);
                  const scoreColor =
                    (deal.score || 0) >= 70
                      ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                      : (deal.score || 0) >= 40
                      ? "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30"
                      : "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
                  return (
                    <tr
                      key={deal.id}
                      className="border-b border-border/30 transition-all duration-150 hover:bg-accent-soft/30"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-card-foreground">
                        {deal.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {stage?.name || "Unassigned"}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-card-foreground">
                        €{(deal.value || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm ${scoreColor}`}
                        >
                          {deal.score || 50}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {deal.last_activity_at
                          ? new Date(deal.last_activity_at).toLocaleDateString()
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
        <AddDealDialog
          stages={stages}
          organizationId={organizationId}
          onClose={() => setShowDialog(false)}
          onSuccess={() => {
            window.location.reload();
          }}
        />
      )}

      {organizationPlan === "free" && (
        <div className="rounded-lg border border-border/50 bg-muted/50 p-4 text-center text-sm text-muted-foreground">
          <p>
            Upgrade to unlock CSV export and advanced features.{" "}
            <a
              href={`/dashboard/${organizationId}/settings`}
              className="font-medium text-primary hover:underline"
            >
              Upgrade now
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

