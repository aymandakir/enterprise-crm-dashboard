// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { TrendingUp, Users, Handshake, DollarSign } from "lucide-react";
import { getCurrentOrg } from "@/lib/auth/getCurrentOrg";
import { getDeals } from "@/lib/db/deals";
import { getActivities } from "@/lib/db/activities";
import { getPipelineStages } from "@/lib/db/pipeline";
import { EasterEgg } from "@/components/easter-egg";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function OrgDashboardPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;

  let orgContext;
  try {
    orgContext = await getCurrentOrg(orgSlug);
  } catch {
    redirect("/login");
  }

  const supabase = await createServerSupabaseClient();

  // Fetch deals
  const { deals } = await getDeals({
    organizationId: orgContext.organization.id,
  });

  // Fetch pipeline stages
  const stages = await getPipelineStages(orgContext.organization.id);

  // Calculate closed stages
  const closedStages = stages.filter((s) => s.is_closed);
  const closedStageIds = closedStages.map((s) => s.id);
  const wonStageIds = stages.filter((s) => s.is_won).map((s) => s.id);

  // Calculate metrics
  const totalDeals = deals.length;
  const activeDeals = deals.filter((d) => !closedStageIds.includes(d.stage_id || "")).length;

  // Win rate (last 30 days)
  const last30Days = new Date();
  last30Days.setDate(last30Days.getDate() - 30);
  const recentDeals = deals.filter(
    (d) => new Date(d.created_at) >= last30Days
  );
  const recentClosed = recentDeals.filter((d) =>
    closedStageIds.includes(d.stage_id || "")
  );
  const recentWon = recentClosed.filter((d) =>
    wonStageIds.includes(d.stage_id || "")
  );
  const winRate =
    recentClosed.length > 0
      ? Math.round((recentWon.length / recentClosed.length) * 100)
      : 0;

  const pipelineValue = deals
    .filter((d) => !closedStageIds.includes(d.stage_id || ""))
    .reduce((sum, d) => sum + (d.value || 0), 0);

  // Hot deals (top 5 by score and last activity)
  const hotDeals = [...deals]
    .filter((d) => !closedStageIds.includes(d.stage_id || ""))
    .sort((a, b) => {
      const scoreDiff = (b.score || 0) - (a.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      const aDate = a.last_activity_at
        ? new Date(a.last_activity_at).getTime()
        : 0;
      const bDate = b.last_activity_at
        ? new Date(b.last_activity_at).getTime()
        : 0;
      return bDate - aDate;
    })
    .slice(0, 5);

  // Recent activity
  const { activities } = await getActivities({
    organizationId: orgContext.organization.id,
    limit: 10,
  });

  const kpiData = [
    {
      title: "Total Deals",
      value: totalDeals.toLocaleString(),
      icon: Users,
    },
    {
      title: "Active Deals",
      value: activeDeals.toString(),
      icon: Handshake,
    },
    {
      title: "Win Rate",
      value: `${winRate}%`,
      icon: TrendingUp,
    },
    {
      title: "Pipeline Value",
      value: `€${pipelineValue.toLocaleString()}`,
      icon: DollarSign,
    },
  ];

  return (
    <>
      <EasterEgg />
      <div className="space-y-8">
        {/* Hero Header */}
        <div className="space-y-4">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tighter text-card-foreground md:text-5xl">
              Dashboard Overview
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              Monitor your pipeline performance and track key metrics
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="group relative overflow-hidden rounded-full border border-accent/30 bg-accent-soft/50 px-4 py-1.5 text-xs font-medium text-accent-foreground backdrop-blur-sm transition-all hover:border-accent/50 hover:bg-accent-soft/70 hover:shadow-sm hover:shadow-accent/20">
              <span className="relative z-10">Realtime pipeline</span>
            </div>
            <div className="group relative overflow-hidden rounded-full border border-accent/30 bg-accent-soft/50 px-4 py-1.5 text-xs font-medium text-accent-foreground backdrop-blur-sm transition-all hover:border-accent/50 hover:bg-accent-soft/70 hover:shadow-sm hover:shadow-accent/20">
              <span className="relative z-10">AI lead scoring enabled</span>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {kpiData.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.title}
                className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md hover:shadow-accent/10"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-accent-soft/0 via-accent-soft/0 to-accent-soft/10 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                <div className="relative flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">
                      {kpi.title}
                    </p>
                    <p className="text-2xl font-bold tracking-tight text-card-foreground">
                      {kpi.value}
                    </p>
                  </div>
                  <div className="rounded-full bg-primary/10 p-3 transition-all group-hover:bg-primary/15 group-hover:scale-110">
                    <Icon className="h-5 w-5 text-primary transition-transform group-hover:scale-110" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Hot Deals Today */}
          <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
            <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
            <div className="border-b border-border/50 p-6">
              <h2 className="text-lg font-semibold tracking-tight text-card-foreground">
                Hot Deals Today
              </h2>
            </div>
            <div className="p-6">
              {hotDeals.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active deals yet</p>
              ) : (
                <div className="space-y-3">
                  {hotDeals.map((deal) => {
                    const scoreColor =
                      (deal.score || 0) >= 70
                        ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                        : (deal.score || 0) >= 40
                        ? "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30"
                        : "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
                    return (
                      <div
                        key={deal.id}
                        className="group/item flex items-center justify-between rounded-lg border border-border/50 bg-background/50 p-3 transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft/30 hover:shadow-sm"
                      >
                        <div>
                          <p className="font-medium text-card-foreground">
                            {deal.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            €{(deal.value || 0).toLocaleString()}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm transition-all ${scoreColor}`}
                        >
                          {deal.score || 50}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
            <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
            <div className="border-b border-border/50 p-6">
              <h2 className="text-lg font-semibold tracking-tight text-card-foreground">
                Recent Activity
              </h2>
            </div>
            <div className="p-6">
              {activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity yet</p>
              ) : (
                <div className="space-y-3">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="group/item flex items-center justify-between rounded-lg border border-border/50 bg-background/50 p-3 text-sm transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft/30 hover:shadow-sm"
                    >
                      <div>
                        <p className="font-medium text-card-foreground">
                          {activity.title}
                        </p>
                        <p className="text-muted-foreground">
                          {new Date(activity.occurred_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}


