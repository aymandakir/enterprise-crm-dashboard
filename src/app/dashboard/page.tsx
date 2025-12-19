"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12
// WORLD-CLASS DASHBOARD - Comprehensive metrics, easy to understand

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import {
  TrendingUp,
  Users,
  Handshake,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Target,
  Zap,
  BarChart3,
  Calendar,
  Activity,
} from "lucide-react";

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState({
    leads: 0,
    deals: 0,
    conversion: 0,
    revenue: 0,
    avgDealSize: 0,
    salesCycle: 0,
  });
  const { scrollY } = useScroll();
  const navY = useTransform(scrollY, [0, 100], [0, -8]);
  const heroRef = useRef(null);
  const heroInView = useInView(heroRef, { once: true, margin: "-100px" });

  useEffect(() => {
    setMounted(true);
    // Animate stats counter
    const animateStats = () => {
      let leads = 0;
      const targetLeads = 247;
      const interval = setInterval(() => {
        leads += Math.ceil(targetLeads / 50);
        if (leads >= targetLeads) {
          leads = targetLeads;
          clearInterval(interval);
        }
        setStats({
          leads,
          deals: 1247,
          conversion: 34,
          revenue: 2847000,
          avgDealSize: 2285,
          salesCycle: 28,
        });
      }, 30);
    };
    animateStats();
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#000000] text-[#FFFFFF] flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#FFFFFF] border-t-transparent mx-auto mb-4" />
          <p className="text-sm text-[rgba(255,255,255,0.6)]">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Sample data for charts and visualizations
  const pipelineData = [
    { stage: "Qualification", deals: 12, value: 145000, probability: 10 },
    { stage: "Discovery", deals: 8, value: 230000, probability: 25 },
    { stage: "Proposal", deals: 15, value: 450000, probability: 50 },
    { stage: "Negotiation", deals: 6, value: 180000, probability: 75 },
    { stage: "Closed Won", deals: 24, value: 720000, probability: 100 },
  ];

  const recentDeals = [
    { name: "Enterprise Deal - TechCorp", value: 50000, stage: "Proposal", score: 85, days: 12 },
    { name: "SMB Deal - StartupXYZ", value: 15000, stage: "Discovery", score: 72, days: 8 },
    { name: "Mid-Market - GrowthCo", value: 35000, stage: "Negotiation", score: 91, days: 5 },
    { name: "Enterprise Deal - GlobalInc", value: 75000, stage: "Proposal", score: 78, days: 15 },
    { name: "SMB Deal - LocalBiz", value: 8000, stage: "Qualification", score: 45, days: 3 },
  ];

  const kpiCards = [
    {
      title: "Total Revenue",
      value: `$${(stats.revenue / 1000).toFixed(0)}K`,
      change: "+18.2%",
      trend: "up",
      icon: DollarSign,
      description: "Total revenue this quarter",
      color: "text-green-400",
    },
    {
      title: "Active Deals",
      value: stats.deals.toString(),
      change: "+12",
      trend: "up",
      icon: Handshake,
      description: "Deals in pipeline",
      color: "text-blue-400",
    },
    {
      title: "Win Rate",
      value: `${stats.conversion}%`,
      change: "+5.4%",
      trend: "up",
      icon: Target,
      description: "Deals closed successfully",
      color: "text-purple-400",
    },
    {
      title: "Avg Deal Size",
      value: `$${stats.avgDealSize.toLocaleString()}`,
      change: "+8.1%",
      trend: "up",
      icon: TrendingUp,
      description: "Average deal value",
      color: "text-yellow-400",
    },
    {
      title: "Sales Cycle",
      value: `${stats.salesCycle} days`,
      change: "-3 days",
      trend: "down",
      icon: Clock,
      description: "Average time to close",
      color: "text-orange-400",
    },
    {
      title: "Pipeline Value",
      value: "$1.2M",
      change: "+24.5%",
      trend: "up",
      icon: Zap,
      description: "Total pipeline value",
      color: "text-cyan-400",
    },
  ];

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF]">
      {/* Navbar */}
      <motion.nav
        style={{
          y: navY,
          paddingTop: "max(0px, env(safe-area-inset-top))",
        } as React.CSSProperties & { y: any }}
        className="fixed top-0 z-50 w-full bg-[#000000]/80 backdrop-blur-md border-b border-[rgba(255,255,255,0.1)]"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-[rgba(255,255,255,0.1)] flex items-center justify-center">
                <BarChart3 className="h-4 w-4" />
              </div>
              <span className="text-base sm:text-lg font-semibold tracking-tight">Dashboard</span>
            </div>
            <Link
              href="/"
              className="text-xs sm:text-sm font-medium text-[rgba(255,255,255,0.7)] transition-opacity hover:opacity-100 px-3 sm:px-4 py-2 rounded-lg hover:bg-[rgba(255,255,255,0.1)]"
            >
              <span className="hidden sm:inline">← Back to Home</span>
              <span className="sm:hidden">← Home</span>
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* Main Content - Minimal top spacing */}
      <main className="pt-14 sm:pt-16 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {/* Hero Section - Compact */}
          <section ref={heroRef} className="mb-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={heroInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col md:flex-row md:items-center md:justify-between gap-3"
            >
              <div className="flex-1">
                <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.2)] bg-[rgba(255,255,255,0.05)] px-3 py-0.5 text-xs font-medium">
                  <Activity className="h-3 w-3" />
                  Live Dashboard
                </div>
                <h1 className="text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-tight mb-1 mt-1">
                  Sales Performance Overview
                </h1>
                <p className="text-sm text-[rgba(255,255,255,0.7)]">
                  Real-time insights into your sales pipeline, revenue, and team performance.
                </p>
              </div>
              {/* Quick Summary Stats */}
              <div className="flex gap-3 md:gap-4 shrink-0">
                <div className="text-center">
                  <div className="text-lg md:text-xl font-bold">{stats.deals}</div>
                  <div className="text-xs text-[rgba(255,255,255,0.6)]">Deals</div>
                </div>
                <div className="text-center">
                  <div className="text-lg md:text-xl font-bold">${(stats.revenue / 1000).toFixed(0)}K</div>
                  <div className="text-xs text-[rgba(255,255,255,0.6)]">Revenue</div>
                </div>
                <div className="text-center">
                  <div className="text-lg md:text-xl font-bold">{stats.conversion}%</div>
                  <div className="text-xs text-[rgba(255,255,255,0.6)]">Win Rate</div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* KPI Grid - 6 Cards */}
          <section className="mb-8 sm:mb-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {kpiCards.map((kpi, index) => {
                const Icon = kpi.icon;
                return (
                  <motion.div
                    key={kpi.title}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{
                      duration: 0.5,
                      delay: index * 0.1,
                      ease: [0.25, 0.1, 0.25, 1],
                    }}
                    whileHover={{
                      y: -4,
                      transition: { duration: 0.3 },
                    }}
                    className="group rounded-2xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-6 transition-all duration-300 hover:bg-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.2)]"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <p className="text-xs font-medium uppercase tracking-wider text-[rgba(255,255,255,0.5)] mb-1">
                          {kpi.title}
                        </p>
                        <p className="text-3xl font-bold tracking-tight mb-2">{kpi.value}</p>
                        <div className="flex items-center gap-2 text-sm">
                          {kpi.trend === "up" ? (
                            <ArrowUpRight className={`h-4 w-4 ${kpi.color}`} />
                          ) : (
                            <ArrowDownRight className={`h-4 w-4 text-green-400`} />
                          )}
                          <span className={kpi.trend === "up" ? kpi.color : "text-green-400"}>
                            {kpi.change}
                          </span>
                          <span className="text-[rgba(255,255,255,0.5)]">vs last month</span>
                        </div>
                      </div>
                      <div className={`rounded-xl bg-[rgba(255,255,255,0.1)] p-3 ${kpi.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                    <p className="text-xs text-[rgba(255,255,255,0.6)]">{kpi.description}</p>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Pipeline Visualization */}
          <section className="mb-8 sm:mb-12">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="rounded-2xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-8"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight mb-1">Sales Pipeline</h2>
                  <p className="text-sm text-[rgba(255,255,255,0.6)]">
                    Visual breakdown of deals by stage
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">$1.725M</div>
                  <div className="text-xs text-[rgba(255,255,255,0.6)]">Total Pipeline Value</div>
                </div>
              </div>

              <div className="space-y-4">
                {pipelineData.map((stage, index) => (
                  <motion.div
                    key={stage.stage}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.5,
                      delay: index * 0.1,
                    }}
                    className="space-y-2"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <span className="font-medium w-24">{stage.stage}</span>
                        <span className="text-[rgba(255,255,255,0.6)]">{stage.deals} deals</span>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold">${(stage.value / 1000).toFixed(0)}K</span>
                      </div>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${stage.probability}%` }}
                        viewport={{ once: true }}
                        transition={{
                          duration: 1,
                          delay: index * 0.1 + 0.3,
                          ease: "easeOut",
                        }}
                        className="h-full bg-gradient-to-r from-white via-[rgba(255,255,255,0.9)] to-[rgba(255,255,255,0.7)]"
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </section>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-8 sm:mb-12">
            {/* Recent Deals */}
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="rounded-2xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-8"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight mb-1">Top Deals</h2>
                  <p className="text-sm text-[rgba(255,255,255,0.6)]">Highest value opportunities</p>
                </div>
                <span className="text-sm font-medium text-[rgba(255,255,255,0.5)]">
                  Top 5 deals
                </span>
              </div>
              <div className="space-y-4">
                {recentDeals.map((deal, index) => {
                  const scoreColor =
                    deal.score >= 80
                      ? "bg-green-500/20 text-green-400 border-green-500/30"
                      : deal.score >= 60
                      ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                      : "bg-orange-500/20 text-orange-400 border-orange-500/30";
                  return (
                    <motion.div
                      key={deal.name}
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.4,
                        delay: index * 0.1,
                      }}
                      className="flex items-center justify-between p-4 rounded-xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.03)] hover:bg-[rgba(255,255,255,0.05)] transition-colors"
                    >
                      <div className="flex-1">
                        <p className="font-medium mb-1">{deal.name}</p>
                        <div className="flex items-center gap-4 text-xs text-[rgba(255,255,255,0.6)]">
                          <span>{deal.stage}</span>
                          <span>•</span>
                          <span>{deal.days} days</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-semibold">${(deal.value / 1000).toFixed(0)}K</span>
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${scoreColor}`}
                        >
                          {deal.score}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.section>

            {/* Performance Metrics */}
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="rounded-2xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-8"
            >
              <div className="mb-6">
                <h2 className="text-xl font-semibold tracking-tight mb-1">Performance Trends</h2>
                <p className="text-sm text-[rgba(255,255,255,0.6)]">Key metrics over time</p>
              </div>
              <div className="space-y-6">
                {[
                  { label: "Revenue Growth", value: "+18.2%", trend: "up", color: "green" },
                  { label: "Deal Velocity", value: "+12.5%", trend: "up", color: "blue" },
                  { label: "Conversion Rate", value: "+5.4%", trend: "up", color: "purple" },
                  { label: "Sales Cycle", value: "-10.7%", trend: "down", color: "orange" },
                ].map((metric, index) => (
                  <motion.div
                    key={metric.label}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.4,
                      delay: index * 0.1,
                    }}
                    className="flex items-center justify-between"
                  >
                    <div>
                      <p className="font-medium mb-1">{metric.label}</p>
                      <div className="h-2 w-32 overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${Math.abs(parseFloat(metric.value))}%` }}
                          viewport={{ once: true }}
                          transition={{
                            duration: 1,
                            delay: index * 0.1 + 0.3,
                          }}
                          className={`h-full ${
                            metric.color === "green"
                              ? "bg-green-500"
                              : metric.color === "blue"
                              ? "bg-blue-500"
                              : metric.color === "purple"
                              ? "bg-purple-500"
                              : "bg-orange-500"
                          }`}
                        />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold">{metric.value}</p>
                      <p className="text-xs text-[rgba(255,255,255,0.6)]">vs last month</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          </div>

          {/* Quick Stats Grid */}
          <section className="mb-8 sm:mb-12">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4"
            >
              {[
                { label: "New Leads", value: "47", icon: Users, color: "blue" },
                { label: "Meetings Scheduled", value: "23", icon: Calendar, color: "purple" },
                { label: "Proposals Sent", value: "15", icon: Target, color: "green" },
                { label: "Deals Closed", value: "8", icon: Handshake, color: "orange" },
              ].map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.4,
                      delay: index * 0.1,
                    }}
                    className="rounded-xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-6 text-center"
                  >
                    <Icon className={`h-6 w-6 mx-auto mb-2 text-${stat.color}-400`} />
                    <p className="text-2xl font-bold mb-1">{stat.value}</p>
                    <p className="text-xs text-[rgba(255,255,255,0.6)]">{stat.label}</p>
                  </motion.div>
                );
              })}
            </motion.div>
          </section>

          {/* Quick Actions Section */}
          <motion.section
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="rounded-2xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] backdrop-blur-sm p-8"
          >
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-4 sm:mb-6">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {[
                { 
                  label: "Manage Deals", 
                  icon: Handshake, 
                  description: "View and edit your pipeline",
                  href: "/dashboard/deals"
                },
                { 
                  label: "View Analytics", 
                  icon: BarChart3, 
                  description: "Deep dive into metrics",
                  href: "/dashboard/analytics"
                },
                { 
                  label: "Manage Contacts", 
                  icon: Users, 
                  description: "Update your contacts",
                  href: "/dashboard/contacts"
                },
              ].map((action, index) => {
                const Icon = action.icon;
                return (
                  <Link key={action.label} href={action.href}>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.4,
                        delay: index * 0.1,
                      }}
                      whileHover={{
                        y: -4,
                        transition: { duration: 0.3 },
                      }}
                      className="rounded-xl border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.03)] p-6 text-center hover:bg-[rgba(255,255,255,0.05)] transition-colors cursor-pointer"
                    >
                      <Icon className="h-8 w-8 mx-auto mb-3 text-[rgba(255,255,255,0.8)]" />
                      <p className="font-semibold mb-1">{action.label}</p>
                      <p className="text-xs text-[rgba(255,255,255,0.6)]">{action.description}</p>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </motion.section>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 border-t border-[rgba(255,255,255,0.1)]">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <p className="text-sm text-[rgba(255,255,255,0.6)]">
              © 2025 Enterprise CRM Dashboard. All rights reserved.
            </p>
            <p className="text-sm text-[#FFFFFF]">
              Made by{" "}
              <a
                href="https://github.com/aymandakir"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:opacity-70 transition-opacity"
              >
                Ayman
              </a>{" "}
              with <span className="text-red-500">❤️</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
