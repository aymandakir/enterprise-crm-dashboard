"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState, useMemo } from "react";
import type { Deal, PipelineStage } from "@/lib/validation/v2";
import {
  LeadsByStageChart,
  ScoreDistributionChart,
  PipelineValueChart,
} from "@/components/analytics/charts";
import { AISummaryPanel } from "@/components/analytics/ai-summary";

interface AnalyticsClientProps {
  deals: Deal[];
  stages: PipelineStage[];
  organizationPlan: string;
}

export default function AnalyticsClient({
  deals,
  stages,
  organizationPlan,
}: AnalyticsClientProps) {
  const [dateRange, setDateRange] = useState<"7" | "30" | "90" | "all">("30");
  const [source, setSource] = useState<string>("all");

  // Filter deals by date range
  const filteredDeals = useMemo(() => {
    let filtered = [...deals];

    if (dateRange !== "all") {
      const days = parseInt(dateRange);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      filtered = filtered.filter((d) => new Date(d.created_at) >= cutoff);
    }

    if (source !== "all") {
      filtered = filtered.filter((d) => d.source === source);
    }

    return filtered;
  }, [deals, dateRange, source]);

  // Unique sources
  const sources = Array.from(
    new Set(deals.map((d) => d.source).filter((s): s is string => Boolean(s)))
  );

  // Calculate conversion rate
  const closedDeals = filteredDeals.filter((d) => d.closed_won);
  const conversionRate =
    filteredDeals.length > 0
      ? Math.round((closedDeals.length / filteredDeals.length) * 100)
      : 0;

  // Calculate sales velocity (average days to close)
  const closedWithDates = closedDeals.filter((d) => d.closed_at && d.created_at);
  const avgDaysToClose =
    closedWithDates.length > 0
      ? Math.round(
          closedWithDates.reduce((sum, d) => {
            const created = new Date(d.created_at).getTime();
            const closed = new Date(d.closed_at!).getTime();
            return sum + (closed - created) / (1000 * 60 * 60 * 24);
          }, 0) / closedWithDates.length
        )
      : 0;

  // Calculate pipeline velocity (weighted by stage probability)
  const activeDeals = filteredDeals.filter((d) => !d.closed_won);
  const pipelineVelocity = activeDeals.reduce((sum, d) => {
    const stage = stages.find((s) => s.id === d.stage_id);
    const probability = stage?.probability || d.probability || 0;
    return sum + (d.value || 0) * (probability / 100);
  }, 0);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">
            Analytics
          </h1>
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

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md">
          <p className="text-sm font-medium text-muted-foreground">
            Conversion Rate
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-card-foreground">
            {conversionRate}%
          </p>
        </div>
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md">
          <p className="text-sm font-medium text-muted-foreground">
            Avg Days to Close
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-card-foreground">
            {avgDaysToClose}
          </p>
        </div>
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md">
          <p className="text-sm font-medium text-muted-foreground">
            Pipeline Velocity
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-card-foreground">
            €{Math.round(pipelineVelocity).toLocaleString()}
          </p>
        </div>
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md">
          <p className="text-sm font-medium text-muted-foreground">
            Total Deals
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-card-foreground">
            {filteredDeals.length}
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Leads by Stage */}
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
          <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
            Deals by Stage
          </h2>
          <LeadsByStageChart leads={filteredDeals} stages={stages} />
        </div>

        {/* Score Distribution */}
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
          <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
            Score Distribution
          </h2>
          <ScoreDistributionChart leads={filteredDeals} />
        </div>
      </div>

      {/* Pipeline Value */}
      <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
        <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
          Pipeline Value by Stage
        </h2>
        <PipelineValueChart leads={filteredDeals} stages={stages} />
      </div>

      {/* AI Summary (Pro only) */}
      {organizationPlan !== "free" && (
        <AISummaryPanel
          leads={filteredDeals}
          totalLeads={deals.length}
          activeDeals={activeDeals.length}
          winRate={conversionRate}
          pipelineValue={activeDeals.reduce((sum, d) => sum + (d.value || 0), 0)}
        />
      )}
    </div>
  );
}


