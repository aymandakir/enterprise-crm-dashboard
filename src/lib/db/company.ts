// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { Company, UpdateCompany } from "../validation/v2";

/**
 * Get dashboard metrics for a company
 */
export interface DashboardMetrics {
  totalLeads: number;
  activeDeals: number;
  winRate: number;
  pipelineValue: number;
  hotLeads: Array<{
    id: string;
    name: string;
    company_name: string;
    score: number;
    value_eur: number;
  }>;
  recentActivity: Array<{
    id: string;
    name: string;
    value_eur: number;
    updated_at: string;
  }>;
}

export async function getDashboardMetrics(
  companyId: string
): Promise<DashboardMetrics> {
  const supabase = await createServerSupabaseClient();

  // Get all leads
  const { data: leads } = await supabase
    .from("leads")
    .select("*")
    .eq("company_id", companyId);

  // Get pipeline stages to determine closed stages
  const { data: stages } = await supabase
    .from("pipeline_stages")
    .select("*")
    .eq("company_id", companyId)
    .order("position");

  const closedStages = stages?.filter((s) =>
    s.name.toLowerCase().includes("closed won")
  ) || [];
  const closedStageIds = closedStages.map((s) => s.id);

  // Calculate metrics
  const totalLeads = leads?.length || 0;
  const activeDeals =
    leads?.filter((l) => !closedStageIds.includes(l.stage_id)).length || 0;

  const last30Days = new Date();
  last30Days.setDate(last30Days.getDate() - 30);
  const recentLeads = leads?.filter(
    (l) => new Date(l.created_at) >= last30Days
  ) || [];
  const recentWon = recentLeads.filter((l) =>
    closedStageIds.includes(l.stage_id)
  ).length;
  const winRate =
    recentLeads.length > 0
      ? Math.round((recentWon / recentLeads.length) * 100)
      : 0;

  const pipelineValue =
    leads?.reduce((sum, l) => sum + (l.value_eur || 0), 0) || 0;

  // Hot leads (top 5 by score and last_contacted_at)
  const hotLeads = [...(leads || [])]
    .sort((a, b) => {
      const scoreDiff = (b.score || 0) - (a.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      const aDate = a.last_contacted_at
        ? new Date(a.last_contacted_at).getTime()
        : 0;
      const bDate = b.last_contacted_at
        ? new Date(b.last_contacted_at).getTime()
        : 0;
      return bDate - aDate;
    })
    .slice(0, 5)
    .map((l) => ({
      id: l.id,
      name: l.name,
      company_name: l.company_name,
      score: l.score || 0,
      value_eur: l.value_eur || 0,
    }));

  // Recent activity (last 10 leads created/updated)
  const recentActivity = [...(leads || [])]
    .sort((a, b) => {
      const aDate = new Date(a.updated_at || a.created_at).getTime();
      const bDate = new Date(b.updated_at || b.created_at).getTime();
      return bDate - aDate;
    })
    .slice(0, 10)
    .map((l) => ({
      id: l.id,
      name: l.name,
      value_eur: l.value_eur || 0,
      updated_at: l.updated_at || l.created_at,
    }));

  return {
    totalLeads,
    activeDeals,
    winRate,
    pipelineValue,
    hotLeads,
    recentActivity,
  };
}

/**
 * Update company settings
 */
export async function updateCompany(
  companyId: string,
  data: UpdateCompany
): Promise<Company> {
  const supabase = await createServerSupabaseClient();
  const { data: company, error } = await supabase
    .from("companies")
    .update(data)
    .eq("id", companyId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update company: ${error.message}`);
  }

  return company as Company;
}

