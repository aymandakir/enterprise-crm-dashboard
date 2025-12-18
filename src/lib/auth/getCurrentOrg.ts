// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import { getOrganizationBySlug, getOrganizationById } from "../db/organizations";
import { getUserRole } from "../db/members";
import type { Organization, OrganizationMember, MemberRole } from "../validation/v2";
import { logger } from "../logger";

export interface CurrentOrgContext {
  user: {
    id: string;
    email?: string;
  };
  organization: Organization;
  member: OrganizationMember;
  role: MemberRole;
}

/**
 * Get current organization context from slug (URL-based).
 * 
 * This is the primary function for org-scoped routes. It:
 * - Authenticates the user via Supabase session
 * - Fetches the organization by slug
 * - Verifies the user is a member of the organization
 * - Returns the full context including user, org, member, and role
 * 
 * @param slug - Organization slug from URL (e.g., "acme-corp")
 * @returns CurrentOrgContext with user, organization, member, and role
 * @throws Error if user is not authenticated, org not found, or user is not a member
 * 
 * @example
 * ```ts
 * const context = await getCurrentOrg("acme-corp");
 * // Use context.organization.id for queries
 * // Use context.role for role-based access control
 * ```
 */
export async function getCurrentOrg(slug: string): Promise<CurrentOrgContext> {
  console.log("[getCurrentOrg] Starting for slug:", slug);
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("[getCurrentOrg] Auth error:", authError?.message);
    throw new Error("Not authenticated");
  }

  console.log("[getCurrentOrg] User authenticated:", user.id);

  // Get organization by slug
  console.log("[getCurrentOrg] Fetching organization by slug:", slug);
  let organization = await getOrganizationBySlug(slug, user.id);
  
  // If not found, check getUserOrganizations (handles old schema)
  if (!organization) {
    console.log("[getCurrentOrg] Organization not found via getOrganizationBySlug, checking getUserOrganizations...");
    const { getUserOrganizations } = await import("../db/organizations");
    const userOrgs = await getUserOrganizations(user.id);
    organization = userOrgs.find(org => org.slug === slug) || null;
    
    if (organization) {
      console.log("[getCurrentOrg] Found organization via getUserOrganizations:", organization.name);
    } else {
      console.error("[getCurrentOrg] Organization not found for slug:", slug);
      logger.warn("Organization not found", {
        userId: user.id,
        slug,
        action: "get_current_org",
      });
      throw new Error("Organization not found");
    }
  }

  console.log("[getCurrentOrg] Organization found:", organization.id, organization.name);

  // Get member record
  console.log("[getCurrentOrg] Checking membership for org:", organization.id, "user:", user.id);
  let { data: member } = await supabase
    .from("organization_members")
    .select("*")
    .eq("organization_id", organization.id)
    .eq("user_id", user.id)
    .single();

  // If not a member, check if getUserOrganizations returns this org (fallback for old schema)
  if (!member) {
    console.log("[getCurrentOrg] Member not found, checking getUserOrganizations fallback...");
    const { getUserOrganizations } = await import("../db/organizations");
    const userOrgs = await getUserOrganizations(user.id);
    const hasAccess = userOrgs.some(org => org.id === organization.id || org.slug === slug);
    
    if (hasAccess) {
      console.log("[getCurrentOrg] User has access via getUserOrganizations, auto-adding as member...");
      // Try to auto-add user as member
      const { createAdminSupabaseClient } = await import("../supabase/server");
      const adminSupabase = createAdminSupabaseClient();
      
      // Get role from profile if available
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      
      const roleToAssign = profile?.role === "admin" ? "admin" : "member";
      
      const { error: addError } = await adminSupabase
        .from("organization_members")
        .insert({
          organization_id: organization.id,
          user_id: user.id,
          role: roleToAssign as "admin" | "member" | "owner" | "viewer",
        });
      
      if (addError && addError.code !== "23505") {
        // If not a duplicate error, log it but continue
        console.error("[getCurrentOrg] Failed to auto-add member:", addError);
      }
      
      // Re-check membership
      const { data: newMember } = await supabase
        .from("organization_members")
        .select("*")
        .eq("organization_id", organization.id)
        .eq("user_id", user.id)
        .single();
      
      if (newMember) {
        member = newMember;
        console.log("[getCurrentOrg] Successfully auto-added member");
      } else {
        // If still no member but has access via getUserOrganizations, create a temporary member object
        console.log("[getCurrentOrg] Creating temporary member object for access");
        member = {
          id: user.id, // Temporary ID
          organization_id: organization.id,
          user_id: user.id,
          role: roleToAssign as "admin" | "member" | "owner" | "viewer",
          invited_by: null,
          joined_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        } as OrganizationMember;
      }
    } else {
      console.error("[getCurrentOrg] Member not found and no access via getUserOrganizations");
      console.error("[getCurrentOrg] Member data:", member);
      // Check if user exists in any org
      const { data: allMembers } = await supabase
        .from("organization_members")
        .select("organization_id, user_id")
        .eq("user_id", user.id)
        .limit(5);
      console.log("[getCurrentOrg] User's memberships:", allMembers);
      throw new Error("Not a member of this organization");
    }
  }

  if (!member) {
    throw new Error("Not a member of this organization");
  }

  console.log("[getCurrentOrg] Member found:", member.id);

  const role = await getUserRole(organization.id, user.id);
  if (!role) {
    console.error("[getCurrentOrg] Failed to get user role");
    throw new Error("Failed to determine user role");
  }

  console.log("[getCurrentOrg] User role:", role);

  return {
    user: {
      id: user.id,
      email: user.email,
    },
    organization,
    member: member as OrganizationMember,
    role,
  };
}

/**
 * Get current organization context from organization ID.
 * 
 * Alternative to getCurrentOrg() when you have the org ID instead of slug.
 * Useful for API routes or server actions that receive organization IDs.
 * 
 * @param organizationId - UUID of the organization
 * @returns CurrentOrgContext with user, organization, member, and role
 * @throws Error if user is not authenticated, org not found, or user is not a member
 */
export async function getCurrentOrgById(
  organizationId: string
): Promise<CurrentOrgContext> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Not authenticated");
  }

  // Get organization by ID
  const organization = await getOrganizationById(organizationId, user.id);
  if (!organization) {
    throw new Error("Organization not found");
  }

  // Get member record
  const { data: member, error: memberError } = await supabase
    .from("organization_members")
    .select("*")
    .eq("organization_id", organization.id)
    .eq("user_id", user.id)
    .single();

  if (memberError || !member) {
    throw new Error("Not a member of this organization");
  }

  const role = await getUserRole(organization.id, user.id);
  if (!role) {
    throw new Error("Failed to determine user role");
  }

  return {
    user: {
      id: user.id,
      email: user.email,
    },
    organization,
    member: member as OrganizationMember,
    role,
  };
}

/**
 * Require specific role(s) - throws if user doesn't have required role.
 * 
 * Use this for role-based access control in API routes and server actions.
 * Logs access denials for security monitoring.
 * 
 * @param organizationId - UUID of the organization
 * @param userId - UUID of the user
 * @param requiredRoles - Array of roles that are allowed (e.g., ["owner", "admin"])
 * @throws Error with message "Access denied: Required role..." if user lacks required role
 * 
 * @example
 * ```ts
 * // In an API route
 * await requireRole(orgId, userId, ["owner", "admin"]);
 * // If user is not owner/admin, throws error
 * ```
 */
export async function requireRole(
  organizationId: string,
  userId: string,
  requiredRoles: MemberRole[]
): Promise<void> {
  const role = await getUserRole(organizationId, userId);
  if (!role || !requiredRoles.includes(role)) {
    logger.warn("Access denied: insufficient role", {
      userId,
      organizationId,
      userRole: role,
      requiredRoles,
      action: "require_role",
    });
    throw new Error(
      `Access denied: Required role ${requiredRoles.join(" or ")}`
    );
  }
}

