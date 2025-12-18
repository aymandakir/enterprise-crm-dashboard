"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import type { Company } from "@/lib/validation";

interface SettingsClientProps {
  company: Company;
}

function SettingsClient({ company }: SettingsClientProps) {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pro" }),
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

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">Settings</h1>
        <p className="text-muted-foreground leading-relaxed">
          Manage your company settings and billing
        </p>
      </div>

      <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
        <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
          Company Information
        </h2>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Company Name
            </label>
            <p className="mt-1 text-sm text-card-foreground">{company.name}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground">
              Slug
            </label>
            <p className="mt-1 text-sm text-card-foreground">{company.slug}</p>
          </div>
        </div>
      </div>

      <div className="group relative overflow-hidden rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-accent/30 hover:shadow-md">
        <div className="absolute top-0 h-1 w-full bg-gradient-to-r from-accent via-primary to-accent-soft opacity-0 transition-opacity group-hover:opacity-100" />
        <h2 className="mb-4 text-lg font-semibold tracking-tight text-card-foreground">
          Billing & Plan
        </h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-card-foreground">Current Plan</p>
              <p className="text-sm text-muted-foreground">
                {company.plan === "pro" ? "Pro Plan" : "Starter Plan"}
              </p>
            </div>
            {company.plan === "starter" && (
              <button
                onClick={handleUpgrade}
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50"
              >
                <CreditCard className="h-4 w-4" />
                {loading ? "Processing..." : "Upgrade to Pro"}
              </button>
            )}
          </div>

          {company.plan === "pro" && (
            <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400 backdrop-blur-sm">
              You are on the Pro plan. Thank you for your subscription!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SettingsClient;
