// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { Company, CreateCompany, UpdateCompany } from "../validation/v2";

export interface GetCompaniesOptions {
  organizationId: string;
  search?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get companies for an organization
 */
export async function getCompanies(
  options: GetCompaniesOptions
): Promise<{ companies: Company[]; total: number }> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("companies")
    .select("*", { count: "exact" })
    .eq("organization_id", options.organizationId)
    .order("updated_at", { ascending: false });

  if (options.search) {
    query = query.or(`name.ilike.%${options.search}%`);
  }

  if (options.limit) {
    query = query.limit(options.limit);
  }

  if (options.offset) {
    query = query.range(
      options.offset,
      options.offset + (options.limit || 100) - 1
    );
  }

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Failed to fetch companies: ${error.message}`);
  }

  return {
    companies: (data || []) as Company[],
    total: count || 0,
  };
}

/**
 * Get a single company by ID
 */
export async function getCompanyById(
  companyId: string,
  organizationId: string
): Promise<Company | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("companies")
    .select("*")
    .eq("id", companyId)
    .eq("organization_id", organizationId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch company: ${error.message}`);
  }

  return data as Company;
}

/**
 * Create a new company
 */
export async function createCompany(
  data: CreateCompany,
  organizationId: string
): Promise<Company> {
  const supabase = await createServerSupabaseClient();

  const { data: company, error } = await supabase
    .from("companies")
    .insert({
      ...data,
      organization_id: organizationId,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create company: ${error.message}`);
  }

  return company as Company;
}

/**
 * Update a company
 */
export async function updateCompany(
  id: string,
  data: UpdateCompany,
  organizationId: string
): Promise<Company> {
  const supabase = await createServerSupabaseClient();

  const { data: company, error } = await supabase
    .from("companies")
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update company: ${error.message}`);
  }

  return company as Company;
}

/**
 * Delete a company
 */
export async function deleteCompany(
  companyId: string,
  organizationId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("companies")
    .delete()
    .eq("id", companyId)
    .eq("organization_id", organizationId);

  if (error) {
    throw new Error(`Failed to delete company: ${error.message}`);
  }
}


