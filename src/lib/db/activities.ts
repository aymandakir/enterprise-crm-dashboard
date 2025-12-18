// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { Activity, CreateActivity } from "../validation/v2";

export interface GetActivitiesOptions {
  organizationId: string;
  dealId?: string;
  contactId?: string;
  userId?: string;
  type?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get activities for an organization
 */
export async function getActivities(
  options: GetActivitiesOptions
): Promise<{ activities: Activity[]; total: number }> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("activities")
    .select("*", { count: "exact" })
    .eq("organization_id", options.organizationId)
    .order("occurred_at", { ascending: false });

  if (options.dealId) {
    query = query.eq("deal_id", options.dealId);
  }

  if (options.contactId) {
    query = query.eq("contact_id", options.contactId);
  }

  if (options.userId) {
    query = query.eq("user_id", options.userId);
  }

  if (options.type) {
    query = query.eq("type", options.type);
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
    throw new Error(`Failed to fetch activities: ${error.message}`);
  }

  return {
    activities: (data || []) as Activity[],
    total: count || 0,
  };
}

/**
 * Create a new activity
 */
export async function createActivity(
  data: CreateActivity,
  organizationId: string,
  userId: string
): Promise<Activity> {
  const supabase = await createServerSupabaseClient();

  const { data: activity, error } = await supabase
    .from("activities")
    .insert({
      ...data,
      organization_id: organizationId,
      user_id: userId,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create activity: ${error.message}`);
  }

  return activity as Activity;
}

/**
 * Get recent activities for a deal
 */
export async function getDealActivities(
  dealId: string,
  organizationId: string,
  limit: number = 20
): Promise<Activity[]> {
  const { activities } = await getActivities({
    organizationId,
    dealId,
    limit,
  });
  return activities;
}

/**
 * Get recent activities for a contact
 */
export async function getContactActivities(
  contactId: string,
  organizationId: string,
  limit: number = 20
): Promise<Activity[]> {
  const { activities } = await getActivities({
    organizationId,
    contactId,
    limit,
  });
  return activities;
}


