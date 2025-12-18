// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { OrganizationMember, MemberRole } from "../validation/v2";

/**
 * Get all members of an organization
 */
export async function getOrganizationMembers(
  organizationId: string
): Promise<OrganizationMember[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("*")
    .eq("organization_id", organizationId)
    .order("joined_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch members: ${error.message}`);
  }

  return (data || []) as OrganizationMember[];
}

/**
 * Get user's role in an organization
 */
export async function getUserRole(
  organizationId: string,
  userId: string
): Promise<MemberRole | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    return null;
  }

  return data.role as MemberRole;
}

/**
 * Add a member to an organization
 */
export async function addOrganizationMember(
  organizationId: string,
  userId: string,
  role: MemberRole,
  invitedBy: string
): Promise<OrganizationMember> {
  const supabase = await createServerSupabaseClient();

  // Check if user is already a member
  const { data: existing } = await supabase
    .from("organization_members")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .single();

  if (existing) {
    throw new Error("User is already a member of this organization");
  }

  // Check seat limits
  const { data: org } = await supabase
    .from("organizations")
    .select("seats, max_seats")
    .eq("id", organizationId)
    .single();

  if (org && org.seats >= org.max_seats) {
    throw new Error("Organization has reached its seat limit");
  }

  const { data, error } = await supabase
    .from("organization_members")
    .insert({
      organization_id: organizationId,
      user_id: userId,
      role,
      invited_by: invitedBy,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to add member: ${error.message}`);
  }

  // Update seat count
  await supabase
    .from("organizations")
    .update({ seats: (org?.seats || 0) + 1 })
    .eq("id", organizationId);

  return data as OrganizationMember;
}

/**
 * Update member role
 */
export async function updateMemberRole(
  organizationId: string,
  userId: string,
  newRole: MemberRole,
  updatedBy: string
): Promise<OrganizationMember> {
  // Verify updater is admin/owner
  const updaterRole = await getUserRole(organizationId, updatedBy);
  if (!updaterRole || !["owner", "admin"].includes(updaterRole)) {
    throw new Error("Access denied: Admin or owner role required");
  }

  // Prevent changing owner role
  const memberRole = await getUserRole(organizationId, userId);
  if (memberRole === "owner" && newRole !== "owner") {
    throw new Error("Cannot change owner role");
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("organization_members")
    .update({ role: newRole })
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update member role: ${error.message}`);
  }

  return data as OrganizationMember;
}

/**
 * Remove member from organization
 */
export async function removeOrganizationMember(
  organizationId: string,
  userId: string,
  removedBy: string
): Promise<void> {
  // Verify remover is admin/owner
  const removerRole = await getUserRole(organizationId, removedBy);
  if (!removerRole || !["owner", "admin"].includes(removerRole)) {
    throw new Error("Access denied: Admin or owner role required");
  }

  // Prevent removing owner
  const memberRole = await getUserRole(organizationId, userId);
  if (memberRole === "owner") {
    throw new Error("Cannot remove organization owner");
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("organization_members")
    .delete()
    .eq("organization_id", organizationId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to remove member: ${error.message}`);
  }

  // Update seat count
  const { data: org } = await supabase
    .from("organizations")
    .select("seats")
    .eq("id", organizationId)
    .single();

  if (org) {
    await supabase
      .from("organizations")
      .update({ seats: Math.max(0, org.seats - 1) })
      .eq("id", organizationId);
  }
}


