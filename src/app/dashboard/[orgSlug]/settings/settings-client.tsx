"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState } from "react";
import { CreditCard } from "lucide-react";
import type { Organization, MemberRole } from "@/lib/validation/v2";
import { PLAN_LIMITS } from "@/lib/billing/plans-client";

interface SettingsClientProps {
  organization: Organization;
  userRole: MemberRole;
}

function SettingsClient({ organization, userRole }: SettingsClientProps) {
  const [loading, setLoading] = useState(false);
  const planLimits = PLAN_LIMITS[organization.plan];
  const isDemoOrg = organization.slug === "demo-company";

  const handleUpgrade = async () => {
    // Prevent upgrades for demo organizations
    if (isDemoOrg) {
      alert("Demo workspaces cannot process real payments. Please create a real organization to upgrade your plan.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organization.id,
          plan: organization.plan === "free" ? "starter" : "pro",
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (errorData.error?.includes("Stripe") || errorData.error?.includes("STRIPE")) {
          alert("Stripe is not configured. Please add STRIPE_SECRET_KEY to your environment variables to enable payments.");
        } else {
          alert(`Failed to start upgrade: ${errorData.error || "Unknown error"}`);
        }
        return;
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      } else {
        alert("No checkout URL returned. Stripe may not be configured.");
      }
    } catch (error) {
      console.error("Upgrade error:", error);
      alert("Failed to start upgrade process. Make sure Stripe is configured in your environment variables.");
    } finally {
      setLoading(false);
    }
  };

  const canManageBilling = ["owner", "admin"].includes(userRole);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">
          Settings
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          Manage your organization settings and billing
        </p>
      </div>

      {/* Demo Warning */}
      {isDemoOrg && (
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4 backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 h-5 w-5 rounded-full bg-yellow-500 flex-shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-yellow-700 dark:text-yellow-400">
                Demo Workspace
              </h3>
              <p className="mt-1 text-xs text-yellow-600 dark:text-yellow-500 leading-relaxed">
                This is a demo workspace with sample data. Real payments and email actions are disabled. 
                Create a real organization to use production features.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Organization Info */}
      <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
        <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
          Organization Information
        </h2>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Organization Name
            </label>
            <p className="mt-1 text-sm text-card-foreground">{organization.name}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Slug
            </label>
            <p className="mt-1 text-sm text-card-foreground">{organization.slug}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Members
            </label>
            <p className="mt-1 text-sm text-card-foreground">
              {organization.seats} / {organization.max_seats} seats used
            </p>
          </div>
        </div>
      </div>

      {/* Billing & Plan */}
      {canManageBilling && (
        <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
          <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
          <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
            Billing & Plan
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-card-foreground">Current Plan</p>
                <p className="text-sm text-muted-foreground capitalize">
                  {organization.plan} Plan
                </p>
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <p>• {planLimits.max_seats} seats</p>
                  <p>• {planLimits.max_deals === -1 ? "Unlimited" : planLimits.max_deals} deals</p>
                  <p>• {planLimits.max_contacts === -1 ? "Unlimited" : planLimits.max_contacts} contacts</p>
                  <p>• {planLimits.max_ai_scoring_per_month === -1 ? "Unlimited" : planLimits.max_ai_scoring_per_month.toLocaleString()} AI scoring calls/month</p>
                </div>
              </div>
              {organization.plan !== "enterprise" && !isDemoOrg && (
                <button
                  onClick={handleUpgrade}
                  disabled={loading}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  aria-label="Upgrade plan"
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  {loading ? "Processing..." : "Upgrade Plan"}
                </button>
              )}
              {isDemoOrg && (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-xs text-yellow-700 dark:text-yellow-400 backdrop-blur-sm">
                  Upgrades disabled for demo workspaces
                </div>
              )}
            </div>

            {organization.plan === "enterprise" && (
              <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400 backdrop-blur-sm">
                You are on the Enterprise plan with unlimited features.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SettingsClient;

