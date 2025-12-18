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
 * Get current organization context from slug (URL-based)
 */
export async function getCurrentOrg(slug: string): Promise<CurrentOrgContext> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Not authenticated");
  }

  // Get organization by slug
  const organization = await getOrganizationBySlug(slug, user.id);
  if (!organization) {
    logger.warn("Organization not found", {
      userId: user.id,
      slug,
      action: "get_current_org",
    });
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
 * Get current organization context from ID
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
 * Require specific role(s) - throws if user doesn't have required role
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

