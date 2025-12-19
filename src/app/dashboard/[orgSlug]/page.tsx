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
            <h1 className="text-4xl font-bold tracking-tighter text-[#F8FAFC] md:text-5xl">
              Dashboard Overview
            </h1>
            <p className="text-lg text-[#CBD5E1] leading-relaxed">
              Monitor your pipeline performance and track key metrics
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="group relative overflow-hidden rounded-full border border-[rgba(139,92,246,0.3)] bg-[rgba(139,92,246,0.1)] px-4 py-1.5 text-xs font-medium text-[#A78BFA] backdrop-blur-[24px] transition-all hover:border-[rgba(139,92,246,0.5)] hover:bg-[rgba(139,92,246,0.15)] hover:shadow-[0_0_20px_rgba(139,92,246,0.3)]">
              <span className="relative z-10">Realtime pipeline</span>
            </div>
            <div className="group relative overflow-hidden rounded-full border border-[rgba(6,182,212,0.3)] bg-[rgba(6,182,212,0.1)] px-4 py-1.5 text-xs font-medium text-[#06B6D4] backdrop-blur-[24px] transition-all hover:border-[rgba(6,182,212,0.5)] hover:bg-[rgba(6,182,212,0.15)] hover:shadow-[0_0_20px_rgba(6,182,212,0.3)]">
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
                className="group glass relative overflow-hidden rounded-xl p-6 transition-all duration-300 hover:-translate-y-1 hover:glow-purple"
              >
                <div className="relative flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#94A3B8]">
                      {kpi.title}
                    </p>
                    <p className="text-2xl font-bold tracking-tight bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] bg-clip-text text-transparent">
                      {kpi.value}
                    </p>
                  </div>
                  <div className="rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#06B6D4] p-3 transition-all group-hover:scale-110">
                    <Icon className="h-5 w-5 text-[#0A0A1A] transition-transform group-hover:scale-110" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Hot Deals Today */}
          <div className="group glass relative overflow-hidden rounded-xl transition-all duration-300 hover:glow-purple">
            <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#8B5CF6] opacity-0 transition-opacity group-hover:opacity-100" />
            <div className="border-b border-[rgba(139,92,246,0.2)] p-6">
              <h2 className="text-lg font-semibold tracking-tight text-[#F8FAFC]">
                Hot Deals Today
              </h2>
            </div>
            <div className="p-6">
              {hotDeals.length === 0 ? (
                <p className="text-sm text-[#94A3B8]">No active deals yet</p>
              ) : (
                <div className="space-y-3">
                  {hotDeals.map((deal) => {
                    const scoreColor =
                      (deal.score || 0) >= 70
                        ? "bg-[rgba(16,185,129,0.2)] text-[#10B981] border-[rgba(16,185,129,0.3)]"
                        : (deal.score || 0) >= 40
                        ? "bg-[rgba(6,182,212,0.2)] text-[#06B6D4] border-[rgba(6,182,212,0.3)]"
                        : "bg-[rgba(239,68,68,0.2)] text-[#EF4444] border-[rgba(239,68,68,0.3)]";
                    return (
                      <div
                        key={deal.id}
                        className="group/item flex items-center justify-between rounded-lg border border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.05)] p-3 transition-all duration-200 hover:border-[rgba(139,92,246,0.4)] hover:bg-[rgba(255,255,255,0.08)] hover:shadow-[0_0_10px_rgba(139,92,246,0.2)]"
                      >
                        <div>
                          <p className="font-medium text-[#F8FAFC]">
                            {deal.name}
                          </p>
                          <p className="text-sm text-[#CBD5E1]">
                            €{(deal.value || 0).toLocaleString()}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-[24px] transition-all ${scoreColor}`}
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
          <div className="group glass relative overflow-hidden rounded-xl transition-all duration-300 hover:glow-cyan">
            <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-[#06B6D4] via-[#8B5CF6] to-[#06B6D4] opacity-0 transition-opacity group-hover:opacity-100" />
            <div className="border-b border-[rgba(139,92,246,0.2)] p-6">
              <h2 className="text-lg font-semibold tracking-tight text-[#F8FAFC]">
                Recent Activity
              </h2>
            </div>
            <div className="p-6">
              {activities.length === 0 ? (
                <p className="text-sm text-[#94A3B8]">No activity yet</p>
              ) : (
                <div className="space-y-3">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="group/item flex items-center justify-between rounded-lg border border-[rgba(139,92,246,0.2)] bg-[rgba(255,255,255,0.05)] p-3 text-sm transition-all duration-200 hover:border-[rgba(6,182,212,0.4)] hover:bg-[rgba(255,255,255,0.08)] hover:shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                    >
                      <div>
                        <p className="font-medium text-[#F8FAFC]">
                          {activity.title}
                        </p>
                        <p className="text-[#CBD5E1]">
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


