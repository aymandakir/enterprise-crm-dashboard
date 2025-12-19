"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState, useEffect } from "react";
import { Plus, Table2, LayoutGrid, Download, Search, Handshake } from "lucide-react";
import { createClientSupabaseClient } from "@/lib/supabase/client";
import type { Deal, PipelineStage } from "@/lib/validation/v2";
import { AddDealDialog } from "@/components/deals/add-deal-dialog";
import { EmptyState } from "@/components/ui/empty-state";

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
  const [stages] = useState(initialStages);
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
    } catch {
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
            <h1 className="text-3xl font-bold tracking-tighter text-[#F8FAFC]">
              Deals
            </h1>
            <p className="mt-1 text-[#CBD5E1] leading-relaxed">
              Manage your sales pipeline and track deal progress
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setView(view === "board" ? "table" : "board")}
              className="flex items-center gap-2 rounded-lg border border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.08)] px-3 py-2 text-sm font-medium text-[#F8FAFC] backdrop-blur-[24px] transition-all duration-200 hover:border-[rgba(139,92,246,0.4)] hover:bg-[rgba(255,255,255,0.12)] hover:shadow-[0_0_10px_rgba(139,92,246,0.2)] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] focus:ring-offset-2"
              aria-label={`Switch to ${view === "board" ? "table" : "board"} view`}
            >
              {view === "board" ? (
                <>
                  <Table2 className="h-4 w-4" aria-hidden="true" />
                  Table
                </>
              ) : (
                <>
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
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
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] px-4 py-2 text-sm font-medium text-[#0A0A1A] shadow-lg transition-all duration-200 hover:shadow-[0_0_20px_rgba(6,182,212,0.5)] hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] focus:ring-offset-2"
              aria-label="Add new deal"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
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
              className="w-full rounded-lg border border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.05)] pl-10 pr-4 py-2 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] backdrop-blur-[24px] transition-all duration-200 focus:border-[rgba(6,182,212,0.5)] focus:outline-none focus:ring-2 focus:ring-[rgba(6,182,212,0.3)]"
              aria-label="Search deals"
            />
          </div>
          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="rounded-lg border border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.08)] px-3 py-2 text-sm text-[#F8FAFC] backdrop-blur-[24px] transition-all duration-200 hover:border-[rgba(139,92,246,0.4)] focus:border-[rgba(6,182,212,0.5)] focus:outline-none focus:ring-2 focus:ring-[rgba(6,182,212,0.3)]"
            aria-label="Filter by stage"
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
              className="rounded-lg border border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.08)] px-3 py-2 text-sm text-[#F8FAFC] backdrop-blur-[24px] transition-all duration-200 hover:border-[rgba(139,92,246,0.4)] focus:border-[rgba(6,182,212,0.5)] focus:outline-none focus:ring-2 focus:ring-[rgba(6,182,212,0.3)]"
              aria-label="Filter by owner"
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

      {filteredDeals.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title={searchQuery || filterStage !== "all" || filterOwner !== "all" ? "No deals found" : "No deals yet"}
          description={
            searchQuery || filterStage !== "all" || filterOwner !== "all"
              ? "Try adjusting your search or filters to find deals."
              : "Create your first deal to start tracking your sales pipeline and managing opportunities."
          }
          action={
            !searchQuery && filterStage === "all" && filterOwner === "all"
              ? {
                  label: "Create Deal",
                  onClick: () => setShowDialog(true),
                }
              : undefined
          }
        />
      ) : view === "board" ? (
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
                data-stage-id={stage.id}
                className="group glass min-w-[300px] rounded-xl transition-all duration-300 hover:glow-purple"
              >
                <div className="border-b border-[rgba(139,92,246,0.2)] p-4">
                  <h3 className="font-semibold tracking-tight text-[#F8FAFC]">
                    {stage.name}
                  </h3>
                  <div className="mt-1 flex items-center gap-3 text-sm text-[#94A3B8]">
                    <span>{stageDeals.length} deals</span>
                    {stageValue > 0 && (
                      <span className="font-medium text-[#06B6D4]">
                        €{stageValue.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-2 p-4 min-h-[100px]">
                  {stageDeals.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No deals in this stage</p>
                  ) : (
                    stageDeals.map((deal) => {
                    const scoreColor =
                      (deal.score || 0) >= 70
                        ? "bg-[rgba(16,185,129,0.2)] text-[#10B981] border-[rgba(16,185,129,0.3)]"
                        : (deal.score || 0) >= 40
                        ? "bg-[rgba(6,182,212,0.2)] text-[#06B6D4] border-[rgba(6,182,212,0.3)]"
                        : "bg-[rgba(239,68,68,0.2)] text-[#EF4444] border-[rgba(239,68,68,0.3)]";
                    return (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", deal.id);
                        }}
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
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            // Allow keyboard navigation to move deals between stages
                            // This is a simplified version - full implementation would use arrow keys
                          }
                        }}
                        className="group/item cursor-move rounded-lg border border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.05)] p-3 transition-all duration-200 hover:border-[rgba(139,92,246,0.4)] hover:bg-[rgba(255,255,255,0.08)] hover:shadow-[0_0_10px_rgba(139,92,246,0.2)] hover:-translate-y-0.5 focus-within:ring-2 focus-within:ring-[#8B5CF6] focus-within:ring-offset-2"
                        role="listitem"
                        aria-label={`Deal: ${deal.name}, Value: €${(deal.value || 0).toLocaleString()}, Score: ${deal.score || 50}`}
                        tabIndex={0}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-[#F8FAFC]">
                              {deal.name}
                            </p>
                            <p className="mt-1 text-sm font-medium text-[#06B6D4]">
                              €{(deal.value || 0).toLocaleString()}
                            </p>
                            {deal.last_activity_at && (
                              <p className="mt-1 text-xs text-[#94A3B8]">
                                {new Date(deal.last_activity_at).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-medium backdrop-blur-[24px] transition-all ${scoreColor}`}
                          >
                            {deal.score || 50}
                          </span>
                        </div>
                      </div>
                    );
                  }))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass rounded-xl">
          <div className="overflow-x-auto">
            <table className="w-full" role="table" aria-label="Deals table">
              <thead>
                <tr className="border-b border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.05)]">
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-[#06B6D4]" scope="col">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-[#06B6D4]" scope="col">
                    Stage
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-[#06B6D4]" scope="col">
                    Value
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-[#06B6D4]" scope="col">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-[#06B6D4]" scope="col">
                    Last Activity
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredDeals.map((deal) => {
                  const stage = stages.find((s) => s.id === deal.stage_id);
                  const scoreColor =
                    (deal.score || 0) >= 70
                      ? "bg-[rgba(16,185,129,0.2)] text-[#10B981] border-[rgba(16,185,129,0.3)]"
                      : (deal.score || 0) >= 40
                      ? "bg-[rgba(6,182,212,0.2)] text-[#06B6D4] border-[rgba(6,182,212,0.3)]"
                      : "bg-[rgba(239,68,68,0.2)] text-[#EF4444] border-[rgba(239,68,68,0.3)]";
                  return (
                    <tr
                      key={deal.id}
                      className="border-b border-[rgba(139,92,246,0.1)] transition-all duration-200 hover:bg-[rgba(255,255,255,0.05)] focus-within:bg-[rgba(255,255,255,0.05)] focus-within:ring-2 focus-within:ring-[#8B5CF6] focus-within:ring-offset-2"
                      tabIndex={0}
                      role="row"
                      aria-label={`Deal: ${deal.name}, Stage: ${stage?.name || "Unassigned"}, Value: €${(deal.value || 0).toLocaleString()}, Score: ${deal.score || 50}`}
                    >
                      <td className="px-6 py-4 text-sm font-medium text-[#F8FAFC]" role="gridcell">
                        {deal.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-[#CBD5E1]" role="gridcell">
                        {stage?.name || "Unassigned"}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-[#06B6D4]" role="gridcell">
                        €{(deal.value || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4" role="gridcell">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-[24px] ${scoreColor}`}
                          aria-label={`AI Score: ${deal.score || 50}`}
                        >
                          {deal.score || 50}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-[#94A3B8]" role="gridcell">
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

