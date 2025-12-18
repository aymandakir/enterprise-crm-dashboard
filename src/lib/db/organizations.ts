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

    interface ProfileWithCompany {
      company?: unknown | unknown[];
    }
    const profileWithCompany = profile as ProfileWithCompany;
    if (profileWithCompany && profileWithCompany.company) {
      const company = Array.isArray(profileWithCompany.company) 
        ? profileWithCompany.company[0] 
        : profileWithCompany.company;
      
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

  interface DataItem {
    organization: Organization | Organization[];
  }
  return (data || []).map((item: DataItem) => {
    const org = Array.isArray(item.organization) ? item.organization[0] : item.organization;
    return org as Organization;
  }) as Organization[];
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
  console.log("[getOrganizationBySlug] Looking for organization with slug:", slug);
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      console.log("[getOrganizationBySlug] Organization not found in organizations table, checking old schema...");
      // Organization not found - check if user has access via old schema
      const userOrgs = await getUserOrganizations(userId);
      const orgFromOldSchema = userOrgs.find(org => org.slug === slug);
      
      if (orgFromOldSchema) {
        console.log("[getOrganizationBySlug] Found organization via old schema fallback:", orgFromOldSchema.name);
        // Return the org from old schema - we'll handle membership check separately
        return orgFromOldSchema;
      }
      
      return null;
    }
    console.error("[getOrganizationBySlug] Error fetching organization:", error);
    throw new Error(`Failed to fetch organization: ${error.message}`);
  }
  
  console.log("[getOrganizationBySlug] Found organization:", data.id, data.name);

  // Verify user is a member
  let { data: member } = await supabase
    .from("organization_members")
    .select("id")
    .eq("organization_id", data.id)
    .eq("user_id", userId)
    .single();

  // Check if user has access via getUserOrganizations (handles old schema fallback)
  // This check is done early to determine if we should auto-add
  const userOrgs = await getUserOrganizations(userId);
  const hasAccessViaGetUserOrgs = userOrgs.some(org => org.id === data.id || org.slug === slug);

  // If not a member, check if they have access via old schema (profiles table)
  // and auto-add them as a member
  if (!member) {
    console.log("[getOrganizationBySlug] User not in organization_members, checking old schema...");
    const { data: profile } = await supabase
      .from("profiles")
      .select("company_id, role")
      .eq("id", userId)
      .single();
    
    console.log("[getOrganizationBySlug] Profile data:", profile);
    console.log("[getOrganizationBySlug] Organization ID:", data.id, "Slug:", slug);
    console.log("[getOrganizationBySlug] Has access via getUserOrganizations:", hasAccessViaGetUserOrgs);
    
    // Determine if we should auto-add
    let shouldAutoAdd = false;
    
    if (hasAccessViaGetUserOrgs) {
      console.log("[getOrganizationBySlug] User has access via getUserOrganizations - auto-adding as member");
      shouldAutoAdd = true;
    } else if (profile) {
      // Fallback: Check if company_id matches organization id
      if (profile.company_id === data.id) {
        shouldAutoAdd = true;
        console.log("[getOrganizationBySlug] Found matching company_id");
      } else {
        // Check if this is alpha-agency and user has any company_id (legacy access)
        if (slug === "alpha-agency" && profile.company_id) {
          console.log("[getOrganizationBySlug] User has legacy access to alpha-agency");
          shouldAutoAdd = true;
        }
      }
    }
    
    if (shouldAutoAdd) {
      console.log("[getOrganizationBySlug] Auto-adding user as member...");
      const { createAdminSupabaseClient } = await import("../supabase/server");
      const adminSupabase = createAdminSupabaseClient();
      
      const roleToAssign = profile?.role === "admin" ? "admin" : 
                          profile?.role === "member" ? "member" : 
                          "member";
      
      const { error: addMemberError } = await adminSupabase
        .from("organization_members")
        .insert({
          organization_id: data.id,
          user_id: userId,
          role: roleToAssign as "admin" | "member" | "owner" | "viewer",
        });
      
      if (addMemberError) {
        console.error("[getOrganizationBySlug] Failed to auto-add member:", addMemberError);
        
        // Check if it's a duplicate key error (user already exists)
        if (addMemberError.code === "23505" || addMemberError.message?.includes("duplicate") || addMemberError.message?.includes("unique")) {
          console.log("[getOrganizationBySlug] Member already exists, re-fetching...");
          // Re-check membership - they might have been added by another process
          const { data: existingMember } = await supabase
            .from("organization_members")
            .select("id")
            .eq("organization_id", data.id)
            .eq("user_id", userId)
            .single();
          
          if (existingMember) {
            member = existingMember;
            console.log("[getOrganizationBySlug] Found existing member after duplicate error");
          }
        }
        
        // If user has access via getUserOrganizations, allow them through even if insert failed
        // We'll return the organization anyway - getCurrentOrg will handle creating the member record
        if (!member && hasAccessViaGetUserOrgs) {
          console.log("[getOrganizationBySlug] User has access via getUserOrganizations, allowing access despite insert failure");
          // Don't create dummy member - just allow the function to continue
          // The getCurrentOrg function will handle this case
        }
      } else {
        // Re-check membership after successful insert
        const { data: newMember } = await supabase
          .from("organization_members")
          .select("id")
          .eq("organization_id", data.id)
          .eq("user_id", userId)
          .single();
        
        if (newMember) {
          member = newMember;
          console.log("[getOrganizationBySlug] Successfully auto-added user as member");
        }
      }
    }
    
    // Final check - if still no member and no access via getUserOrganizations, throw error
    if (!member && !hasAccessViaGetUserOrgs) {
      console.error("[getOrganizationBySlug] User has no membership and auto-add failed");
      throw new Error("Access denied: Not a member of this organization");
    } else if (!member && hasAccessViaGetUserOrgs) {
      // User has access but isn't in members table - this is OK, we'll allow it
      console.log("[getOrganizationBySlug] User has access via getUserOrganizations, allowing access");
    }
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
  
  // Member insertion uses admin client to bypass RLS recursion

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

