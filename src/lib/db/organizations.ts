// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { Organization } from "../validation/v2";

/**
 * Get all organizations for the current user
 */
export async function getUserOrganizations(userId: string): Promise<Organization[]> {
  const supabase = await createServerSupabaseClient();
  
  // Try new schema first
  const { data, error } = await supabase
    .from("organization_members")
    .select("organization:organizations(*)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: false });

  // If table doesn't exist, fall back to old schema (companies/profiles)
  const isTableMissingError = error && (
    error.code === "42P01" || 
    error.message?.includes("does not exist") ||
    error.message?.includes("schema cache") ||
    error.message?.includes("organization_members") ||
    error.message?.includes("Could not find the table")
  );
  
  if (isTableMissingError) {
    // Old schema: get company from profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("company:companies(*)")
      .eq("id", userId)
      .single();

    if (profile && (profile as any).company) {
      const company = Array.isArray((profile as any).company) 
        ? (profile as any).company[0] 
        : (profile as any).company;
      
      if (company) {
        // Convert old company to new organization format
        return [{
          id: company.id,
          name: company.name,
          slug: company.slug || company.id.substring(0, 8),
          plan: (company.plan || "starter") as "free" | "starter" | "pro" | "enterprise",
          stripe_customer_id: null,
          stripe_subscription_id: null,
          subscription_status: "active" as const,
          trial_ends_at: null,
          seats: 1,
          max_seats: company.plan === "pro" ? 20 : 5,
          created_at: company.created_at,
          updated_at: company.created_at || company.created_at,
        } as Organization];
      }
    }
    
    return [];
  }

  // If error is something else, throw it
  if (error) {
    throw new Error(`Failed to fetch organizations: ${error.message}`);
  }

  return (data || []).map((item: any) => item.organization) as Organization[];
}

/**
 * Get organization by ID
 */
export async function getOrganizationById(
  organizationId: string,
  userId: string
): Promise<Organization | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", organizationId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch organization: ${error.message}`);
  }

  // Verify user is a member
  const { data: member } = await supabase
    .from("organization_members")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .single();

  if (!member) {
    throw new Error("Access denied: Not a member of this organization");
  }

  return data as Organization;
}

/**
 * Get organization by slug
 */
export async function getOrganizationBySlug(
  slug: string,
  userId: string
): Promise<Organization | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch organization: ${error.message}`);
  }

  // Verify user is a member
  const { data: member } = await supabase
    .from("organization_members")
    .select("id")
    .eq("organization_id", data.id)
    .eq("user_id", userId)
    .single();

  if (!member) {
    throw new Error("Access denied: Not a member of this organization");
  }

  return data as Organization;
}

/**
 * Create a new organization
 * Uses admin client to bypass RLS for initial creation, then regular client for member insertion
 */
export async function createOrganization(
  name: string,
  slug: string,
  userId: string
): Promise<Organization> {
  // Use admin client to bypass RLS for organization creation
  const { createAdminSupabaseClient } = await import("../supabase/server");
  const adminSupabase = createAdminSupabaseClient();
  
  // Also get regular client for member insertion (should work with fixed policy)
  const supabase = await createServerSupabaseClient();

  // Create organization using admin client (bypasses RLS)
  const { data: org, error: orgError } = await adminSupabase
    .from("organizations")
    .insert({
      name,
      slug,
      plan: "free",
      subscription_status: "active",
      seats: 1,
      max_seats: 1,
    })
    .select()
    .single();

  if (orgError) {
    throw new Error(`Failed to create organization: ${orgError.message}`);
  }

  // Add creator as owner using admin client to bypass RLS recursion
  // (The policy fix allows self-insertion, but using admin is safer)
  const { error: memberError } = await adminSupabase
    .from("organization_members")
    .insert({
      organization_id: org.id,
      user_id: userId,
      role: "owner",
    });

  if (memberError) {
    // Rollback organization creation
    await adminSupabase.from("organizations").delete().eq("id", org.id);
    throw new Error(`Failed to add member: ${memberError.message}`);
  }

  return org as Organization;
}

/**
 * Update organization
 */
export async function updateOrganization(
  organizationId: string,
  updates: Partial<Organization>,
  userId: string
): Promise<Organization> {
  // Verify user is admin/owner
  const supabase = await createServerSupabaseClient();
  const { data: member } = await supabase
    .from("organization_members")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .single();

  if (!member || !["owner", "admin"].includes(member.role)) {
    throw new Error("Access denied: Admin or owner role required");
  }

  const { data, error } = await supabase
    .from("organizations")
    .update(updates)
    .eq("id", organizationId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update organization: ${error.message}`);
  }

  return data as Organization;
}

