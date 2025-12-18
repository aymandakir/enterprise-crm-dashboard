// Original implementation: Ayman Dakir (aymandakir) – 2025-12

/**
 * Database schema types and helpers for Supabase
 * 
 * Tables:
 * - companies: Multi-tenant company records
 * - profiles: User profiles linked to companies
 * - pipeline_stages: Customizable pipeline stages per company
 * - leads: Lead records with AI scoring
 */

export type CompanyPlan = "starter" | "pro";

export interface Company {
  id: string;
  name: string;
  slug: string;
  plan: CompanyPlan;
  created_at: string;
}

export interface Profile {
  id: string; // Same as auth.users.id
  company_id: string;
  role: "admin" | "member";
  created_at: string;
}

export interface PipelineStage {
  id: string;
  company_id: string;
  name: string;
  position: number;
  created_at: string;
}

export interface Lead {
  id: string;
  company_id: string;
  stage_id: string;
  name: string;
  email: string;
  company_name: string;
  value_eur: number;
  source: string;
  notes: string | null;
  score: number; // 0-100
  score_rationale: string | null;
  last_contacted_at: string | null;
  created_at: string;
  updated_at: string;
}

// Database table names
export const TABLES = {
  companies: "companies",
  profiles: "profiles",
  pipeline_stages: "pipeline_stages",
  leads: "leads",
} as const;

