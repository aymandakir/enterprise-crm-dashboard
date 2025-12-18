"use client";

import { useState, useEffect } from "react";
import type { Lead, PipelineStage } from "@/lib/validation";
import {
  LeadsByStageChart,
  ScoreDistributionChart,
  PipelineValueChart,
} from "@/components/analytics/charts";
import { AISummaryPanel } from "@/components/analytics/ai-summary";

interface AnalyticsClientProps {
  leads: Lead[];
  stages: PipelineStage[];
  companyPlan: "starter" | "pro";
}

export default function AnalyticsClient({
  leads,
  stages,
  companyPlan,
}: AnalyticsClientProps) {
  const [dateRange, setDateRange] = useState<"7" | "30" | "90" | "all">("30");
  const [source, setSource] = useState<string>("all");

  // Filter leads
  const filteredLeads = leads.filter((lead) => {
    if (source !== "all" && lead.source !== source) return false;

    if (dateRange === "all") return true;
    const days = parseInt(dateRange);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return new Date(lead.created_at) >= cutoff;
  });

  // Leads by stage
  const leadsByStage = stages.map((stage) => ({
    stage: stage.name,
    count: filteredLeads.filter((l) => l.stage_id === stage.id).length,
    value: filteredLeads
      .filter((l) => l.stage_id === stage.id)
      .reduce((sum, l) => sum + (l.value_eur || 0), 0),
  }));

  // Leads by score range
  const scoreRanges = [
    { label: "0-30", min: 0, max: 30 },
    { label: "31-60", min: 31, max: 60 },
    { label: "61-100", min: 61, max: 100 },
  ];

  const leadsByScore = scoreRanges.map((range) => ({
    range: range.label,
    count: filteredLeads.filter(
      (l) => l.score >= range.min && l.score <= range.max
    ).length,
  }));

  // Unique sources
  const sources = Array.from(
    new Set(leads.map((l) => l.source).filter((s): s is string => Boolean(s)))
  );

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">Analytics</h1>
          <p className="mt-1 text-muted-foreground leading-relaxed">
            Insights and performance metrics for your pipeline
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={dateRange}
            onChange={(e) =>
              setDateRange(e.target.value as "7" | "30" | "90" | "all")
            }
            className="rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 hover:border-accent/30 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </select>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm backdrop-blur-sm transition-all duration-150 hover:border-accent/30 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="all">All sources</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Leads by Stage */}
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
          <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
            Leads by Stage
          </h2>
          <LeadsByStageChart leads={filteredLeads} stages={stages} />
        </div>

        {/* Leads by Score Range */}
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
          <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
            Leads by Score Range
          </h2>
          <ScoreDistributionChart leads={filteredLeads} />
        </div>
      </div>

      {/* Pipeline Value by Stage */}
      <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
        <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
          Pipeline Value by Stage
        </h2>
        <PipelineValueChart leads={filteredLeads} stages={stages} />
      </div>

      {companyPlan === "pro" && (
        <AISummaryPanel
          leads={filteredLeads}
          totalLeads={leads.length}
          activeDeals={leads.filter((l) => !stages.some((s) => s.name.toLowerCase().includes("closed won") && s.id === l.stage_id)).length}
          winRate={(() => {
            const last30Days = new Date();
            last30Days.setDate(last30Days.getDate() - 30);
            const recentLeads = leads.filter((l) => new Date(l.created_at) >= last30Days);
            const closedStageIds = stages.filter((s) => s.name.toLowerCase().includes("closed won")).map((s) => s.id);
            const recentWon = recentLeads.filter((l) => closedStageIds.includes(l.stage_id)).length;
            return recentLeads.length > 0 ? Math.round((recentWon / recentLeads.length) * 100) : 0;
          })()}
          pipelineValue={leads.reduce((sum, l) => sum + (l.value_eur || 0), 0)}
        />
      )}

      {companyPlan !== "pro" && (
        <div className="rounded-lg border border-border bg-muted/50 p-4 text-center text-sm text-muted-foreground">
          <p>
            Upgrade to Pro to unlock AI-powered insights and summaries.{" "}
            <a href="/dashboard/settings" className="font-medium text-primary hover:underline">
              Upgrade now
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

