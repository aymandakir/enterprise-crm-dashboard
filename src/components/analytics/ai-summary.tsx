"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState, useEffect } from "react";
import type { Lead } from "@/lib/validation";

interface AISummaryPanelProps {
  leads: Lead[];
  totalLeads: number;
  activeDeals: number;
  winRate: number;
  pipelineValue: number;
}

export function AISummaryPanel({
  leads,
  totalLeads,
  activeDeals,
  winRate,
  pipelineValue,
}: AISummaryPanelProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSummary = async () => {
      setLoading(true);
      try {
        const averageScore =
          leads.length > 0
            ? Math.round(
                leads.reduce((sum, l) => sum + l.score, 0) / leads.length
              )
            : 50;
        const highScoringLeads = leads.filter((l) => l.score >= 70).length;

        const response = await fetch("/api/analytics/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            metrics: {
              totalLeads,
              activeDeals,
              winRate,
              pipelineValue,
              averageScore,
              highScoringLeads,
            },
          }),
        });

        if (response.ok) {
          const data = await response.json();
          setSummary(data.summary);
        }
      } catch (error) {
        console.error("Failed to fetch AI summary:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [leads, totalLeads, activeDeals, winRate, pipelineValue]);

  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-card-foreground">
        AI Summary
      </h2>
      {loading ? (
        <div className="space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        </div>
      ) : summary ? (
        <p className="text-sm text-muted-foreground leading-relaxed">
          {summary}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Average lead score:{" "}
          {leads.length > 0
            ? Math.round(
                leads.reduce((sum, l) => sum + l.score, 0) / leads.length
              )
            : 0}
          . High-scoring leads (70+):{" "}
          {leads.filter((l) => l.score >= 70).length} out of {leads.length}.
        </p>
      )}
    </div>
  );
}

