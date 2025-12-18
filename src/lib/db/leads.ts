// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { CreateLead, UpdateLead, Lead } from "../validation";

export interface GetLeadsOptions {
  stageId?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get leads for a company with optional filters
 */
export async function getLeadsByCompany(
  companyId: string,
  options: GetLeadsOptions = {}
): Promise<Lead[]> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("leads")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  if (options.stageId) {
    query = query.eq("stage_id", options.stageId);
  }

  if (options.search) {
    query = query.or(
      `name.ilike.%${options.search}%,email.ilike.%${options.search}%,company_name.ilike.%${options.search}%`
    );
  }

  if (options.limit) {
    query = query.limit(options.limit);
  }

  if (options.offset) {
    query = query.range(options.offset, options.offset + (options.limit || 100) - 1);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch leads: ${error.message}`);
  }

  return (data || []) as Lead[];
}

/**
 * Get a single lead by ID
 */
export async function getLeadById(
  leadId: string,
  companyId: string
): Promise<Lead | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("id", leadId)
    .eq("company_id", companyId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch lead: ${error.message}`);
  }

  return data as Lead;
}

/**
 * Create a new lead
 */
export async function createLead(
  data: CreateLead & { score?: number; score_rationale?: string | null },
  companyId: string
): Promise<Lead> {
  const supabase = await createServerSupabaseClient();
  const { data: lead, error } = await supabase
    .from("leads")
    .insert({
      ...data,
      company_id: companyId,
      score: data.score || 50,
      value_eur: data.value_eur || 0,
      source: data.source || "",
      notes: data.notes || null,
      score_rationale: data.score_rationale || null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create lead: ${error.message}`);
  }

  return lead as Lead;
}

/**
 * Update a lead
 */
export async function updateLead(
  id: string,
  data: UpdateLead,
  companyId: string
): Promise<Lead> {
  const supabase = await createServerSupabaseClient();
  const { data: lead, error } = await supabase
    .from("leads")
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("company_id", companyId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update lead: ${error.message}`);
  }

  return lead as Lead;
}

/**
 * Move a lead to a new stage
 */
export async function moveLeadToStage(
  leadId: string,
  newStageId: string,
  companyId: string
): Promise<Lead> {
  return updateLead(leadId, { stage_id: newStageId }, companyId);
}

/**
 * Delete a lead
 */
export async function deleteLead(
  leadId: string,
  companyId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("leads")
    .delete()
    .eq("id", leadId)
    .eq("company_id", companyId);

  if (error) {
    throw new Error(`Failed to delete lead: ${error.message}`);
  }
}

