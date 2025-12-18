// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { PipelineStage, CreatePipelineStage, UpdatePipelineStage } from "../validation";

/**
 * Get all pipeline stages for a company
 */
export async function getPipelineStages(
  companyId: string
): Promise<PipelineStage[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("pipeline_stages")
    .select("*")
    .eq("company_id", companyId)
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
  companyId: string
): Promise<PipelineStage | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("pipeline_stages")
    .select("*")
    .eq("id", stageId)
    .eq("company_id", companyId)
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
  companyId: string
): Promise<PipelineStage> {
  const supabase = await createServerSupabaseClient();
  const { data: stage, error } = await supabase
    .from("pipeline_stages")
    .insert({
      ...data,
      company_id: companyId,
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
  companyId: string
): Promise<PipelineStage> {
  const supabase = await createServerSupabaseClient();
  const { data: stage, error } = await supabase
    .from("pipeline_stages")
    .update(data)
    .eq("id", id)
    .eq("company_id", companyId)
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
  companyId: string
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
      .eq("company_id", companyId)
  );

  await Promise.all(promises);

  return getPipelineStages(companyId);
}

/**
 * Delete a pipeline stage
 */
export async function deletePipelineStage(
  stageId: string,
  companyId: string,
  reassignToStageId?: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();

  // If reassigning, move all leads first
  if (reassignToStageId) {
    const { error: updateError } = await supabase
      .from("leads")
      .update({ stage_id: reassignToStageId })
      .eq("stage_id", stageId)
      .eq("company_id", companyId);

    if (updateError) {
      throw new Error(`Failed to reassign leads: ${updateError.message}`);
    }
  }

  const { error } = await supabase
    .from("pipeline_stages")
    .delete()
    .eq("id", stageId)
    .eq("company_id", companyId);

  if (error) {
    throw new Error(`Failed to delete pipeline stage: ${error.message}`);
  }
}

