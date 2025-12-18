// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { PipelineStage, CreatePipelineStage, UpdatePipelineStage } from "../validation/v2";

/**
 * Get all pipeline stages for a company
 */
export async function getPipelineStages(
  organizationId: string
): Promise<PipelineStage[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("pipeline_stages")
    .select("*")
    .eq("organization_id", organizationId)
    .order("position", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch pipeline stages: ${error.message}`);
  }

  return (data || []) as PipelineStage[];
}

/**
 * Get a single pipeline stage by ID
 */
export async function getPipelineStageById(
  stageId: string,
  organizationId: string
): Promise<PipelineStage | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("pipeline_stages")
    .select("*")
    .eq("id", stageId)
    .eq("organization_id", organizationId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch pipeline stage: ${error.message}`);
  }

  return data as PipelineStage;
}

/**
 * Create a new pipeline stage
 */
export async function createPipelineStage(
  data: CreatePipelineStage,
  organizationId: string
): Promise<PipelineStage> {
  const supabase = await createServerSupabaseClient();
  const { data: stage, error } = await supabase
    .from("pipeline_stages")
    .insert({
      ...data,
      organization_id: organizationId,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create pipeline stage: ${error.message}`);
  }

  return stage as PipelineStage;
}

/**
 * Update a pipeline stage
 */
export async function updatePipelineStage(
  id: string,
  data: UpdatePipelineStage,
  organizationId: string
): Promise<PipelineStage> {
  const supabase = await createServerSupabaseClient();
  const { data: stage, error } = await supabase
    .from("pipeline_stages")
    .update(data)
    .eq("id", id)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update pipeline stage: ${error.message}`);
  }

  return stage as PipelineStage;
}

/**
 * Reorder pipeline stages
 */
export async function reorderPipelineStages(
  stageIds: string[],
  organizationId: string
): Promise<PipelineStage[]> {
  const supabase = await createServerSupabaseClient();
  const updates = stageIds.map((id, index) => ({
    id,
    position: index,
  }));

  // Update each stage's position
  const promises = updates.map((update) =>
    supabase
      .from("pipeline_stages")
      .update({ position: update.position })
      .eq("id", update.id)
      .eq("organization_id", organizationId)
  );

  await Promise.all(promises);

  return getPipelineStages(organizationId);
}

/**
 * Delete a pipeline stage
 */
export async function deletePipelineStage(
  stageId: string,
  organizationId: string,
  reassignToStageId?: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();

  // If reassigning, move all deals first
  if (reassignToStageId) {
    const { error: updateError } = await supabase
      .from("deals")
      .update({ stage_id: reassignToStageId })
      .eq("stage_id", stageId)
      .eq("organization_id", organizationId);

    if (updateError) {
      throw new Error(`Failed to reassign deals: ${updateError.message}`);
    }
  }

  const { error } = await supabase
    .from("pipeline_stages")
    .delete()
    .eq("id", stageId)
    .eq("organization_id", organizationId);

  if (error) {
    throw new Error(`Failed to delete pipeline stage: ${error.message}`);
  }
}

