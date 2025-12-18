// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { TrendingUp, Users, Handshake, DollarSign } from "lucide-react";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { getDashboardMetrics } from "@/lib/db/company";
import { EasterEgg } from "@/components/easter-egg";

export default async function DashboardPage() {
  const userCompany = await getCurrentUserCompany();
  
  // Use centralized DB access function
  const metrics = await getDashboardMetrics(userCompany.company.id);

  const kpiData = [
    {
      title: "Total Leads",
      value: metrics.totalLeads.toLocaleString(),
      icon: Users,
    },
    {
      title: "Active Deals",
      value: metrics.activeDeals.toString(),
      icon: Handshake,
    },
    {
      title: "Win Rate",
      value: `${metrics.winRate}%`,
      icon: TrendingUp,
    },
    {
      title: "Pipeline Value",
      value: `€${metrics.pipelineValue.toLocaleString()}`,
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
        {/* Hot Leads Today */}
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
          <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="border-b border-border/50 p-6">
            <h2 className="text-lg font-semibold tracking-tight text-card-foreground">
              Hot Leads Today
            </h2>
          </div>
          <div className="p-6">
            {metrics.hotLeads.length === 0 ? (
              <p className="text-sm text-muted-foreground">No leads yet</p>
            ) : (
              <div className="space-y-3">
                {metrics.hotLeads.map((lead) => {
                  const scoreColor =
                    lead.score >= 70
                      ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                      : lead.score >= 40
                      ? "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30"
                      : "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
                  return (
                    <div
                      key={lead.id}
                      className="group/item flex items-center justify-between rounded-lg border border-border/50 bg-background/50 p-3 transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft/30 hover:shadow-sm"
                    >
                      <div>
                        <p className="font-medium text-card-foreground">
                          {lead.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {lead.company_name}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm transition-all ${scoreColor}`}
                      >
                        {lead.score}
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
            {metrics.recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity yet</p>
            ) : (
              <div className="space-y-3">
                {metrics.recentActivity.map((lead) => (
                  <div
                    key={lead.id}
                    className="group/item flex items-center justify-between rounded-lg border border-border/50 bg-background/50 p-3 text-sm transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft/30 hover:shadow-sm"
                  >
                    <div>
                      <p className="font-medium text-card-foreground">
                        {lead.name}
                      </p>
                      <p className="text-muted-foreground">
                        {new Date(lead.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-medium text-card-foreground">
                      €{lead.value_eur?.toLocaleString() || "0"}
                    </span>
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
