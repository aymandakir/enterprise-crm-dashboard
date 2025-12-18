// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { Deal, CreateDeal, UpdateDeal } from "../validation/v2";

export interface GetDealsOptions {
  organizationId: string;
  stageId?: string;
  ownerId?: string;
  contactId?: string;
  companyId?: string;
  search?: string;
  closed?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Get deals for an organization with filters
 */
export async function getDeals(
  options: GetDealsOptions
): Promise<{ deals: Deal[]; total: number }> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("deals")
    .select("*", { count: "exact" })
    .eq("organization_id", options.organizationId)
    .order("updated_at", { ascending: false });

  if (options.stageId) {
    query = query.eq("stage_id", options.stageId);
  }

  if (options.ownerId) {
    query = query.eq("owner_id", options.ownerId);
  }

  if (options.contactId) {
    query = query.eq("contact_id", options.contactId);
  }

  if (options.companyId) {
    query = query.eq("company_id", options.companyId);
  }

  if (options.closed !== undefined) {
    query = query.eq("closed_won", options.closed);
  }

  if (options.search) {
    query = query.or(
      `name.ilike.%${options.search}%,contact_id.in.(${options.search})`
    );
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
    throw new Error(`Failed to fetch deals: ${error.message}`);
  }

  return {
    deals: (data || []) as Deal[],
    total: count || 0,
  };
}

/**
 * Get a single deal by ID
 */
export async function getDealById(
  dealId: string,
  organizationId: string
): Promise<Deal | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("deals")
    .select("*")
    .eq("id", dealId)
    .eq("organization_id", organizationId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch deal: ${error.message}`);
  }

  return data as Deal;
}

/**
 * Create a new deal
 */
export async function createDeal(
  data: CreateDeal,
  organizationId: string,
  userId: string
): Promise<Deal> {
  const supabase = await createServerSupabaseClient();

  const { data: deal, error } = await supabase
    .from("deals")
    .insert({
      ...data,
      organization_id: organizationId,
      owner_id: data.owner_id || userId,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create deal: ${error.message}`);
  }

  // Create activity log entry
  await supabase.from("activities").insert({
    organization_id: organizationId,
    deal_id: deal.id,
    user_id: userId,
    type: "created",
    title: "Deal created",
    description: `Created deal: ${data.name}`,
  });

  return deal as Deal;
}

/**
 * Update a deal
 */
export async function updateDeal(
  id: string,
  data: UpdateDeal,
  organizationId: string,
  userId: string
): Promise<Deal> {
  const supabase = await createServerSupabaseClient();

  const oldDeal = await getDealById(id, organizationId);
  if (!oldDeal) {
    throw new Error("Deal not found");
  }

  const { data: deal, error } = await supabase
    .from("deals")
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update deal: ${error.message}`);
  }

  // Log stage changes
  if (data.stage_id && data.stage_id !== oldDeal.stage_id) {
    const { data: newStage } = await supabase
      .from("pipeline_stages")
      .select("name")
      .eq("id", data.stage_id)
      .single();

    await supabase.from("activities").insert({
      organization_id: organizationId,
      deal_id: id,
      user_id: userId,
      type: "stage_change",
      title: "Stage changed",
      description: `Moved to ${newStage?.name || "new stage"}`,
      metadata: {
        old_stage_id: oldDeal.stage_id,
        new_stage_id: data.stage_id,
      },
    });
  }

  return deal as Deal;
}

/**
 * Move deal to a new stage
 */
export async function moveDealToStage(
  dealId: string,
  newStageId: string,
  organizationId: string,
  userId: string
): Promise<Deal> {
  return updateDeal(
    dealId,
    { stage_id: newStageId },
    organizationId,
    userId
  );
}

/**
 * Close a deal (won or lost)
 */
export async function closeDeal(
  dealId: string,
  won: boolean,
  organizationId: string,
  userId: string
): Promise<Deal> {
  const supabase = await createServerSupabaseClient();
  const deal = await getDealById(dealId, organizationId);

  if (!deal) {
    throw new Error("Deal not found");
  }

  // Get the "Closed Won" or "Closed Lost" stage
  const { data: closedStage } = await supabase
    .from("pipeline_stages")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("is_closed", true)
    .eq("is_won", won)
    .single();

  const { data: updatedDeal, error } = await supabase
    .from("deals")
    .update({
      closed_won: won,
      closed_at: new Date().toISOString(),
      stage_id: closedStage?.id || deal.stage_id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", dealId)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to close deal: ${error.message}`);
  }

  // Log activity
  await supabase.from("activities").insert({
    organization_id: organizationId,
    deal_id: dealId,
    user_id: userId,
    type: won ? "created" : "updated", // Use appropriate type
    title: won ? "Deal won" : "Deal lost",
    description: `Deal ${won ? "won" : "lost"}`,
  });

  return updatedDeal as Deal;
}

/**
 * Delete a deal
 */
export async function deleteDeal(
  dealId: string,
  organizationId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("deals")
    .delete()
    .eq("id", dealId)
    .eq("organization_id", organizationId);

  if (error) {
    throw new Error(`Failed to delete deal: ${error.message}`);
  }
}


