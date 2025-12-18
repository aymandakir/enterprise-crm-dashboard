// Architected by Ayman Dakir (aymandakir) – 2025-12

import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { createServerSupabaseClient } from "../supabase/server";
import type { Deal } from "../validation/v2";

export interface ScoringFactors {
  dealAge: number;
  activityCount: number;
  stageProgress: number;
  contactEngagement: number;
  companySize: number;
  historicalWinRate: number;
}

export interface ScoringResult {
  score: number;
  rationale: string;
  factors: ScoringFactors;
}

/**
 * Enhanced AI lead scoring using historical data and ML factors.
 * 
 * This function calculates a comprehensive score (0-100) for a deal by:
 * 1. Analyzing deal age, activity count, stage progress, contact engagement
 * 2. Considering company size and historical win rates
 * 3. Using GPT-4o to synthesize factors into a final score with rationale
 * 4. Falling back to factor-based scoring if AI call fails
 * 
 * The score is stored in the deals table and used for prioritization in the UI.
 * 
 * @param dealId - UUID of the deal to score
 * @returns ScoringResult with score (0-100), rationale (string), and factors (object)
 * @throws Error if deal not found or database error occurs
 * 
 * @example
 * ```ts
 * const result = await scoreDeal("deal-uuid");
 * console.log(result.score); // 85
 * console.log(result.rationale); // "High engagement, strong company..."
 * ```
 */
export async function scoreDeal(dealId: string): Promise<ScoringResult> {
  const supabase = await createServerSupabaseClient();

  // Get deal with related data
  const { data: deal } = await supabase
    .from("deals")
    .select(
      `
      *,
      contact:contacts(*),
      company:companies(*),
      activities(count),
      organization:organizations(id)
    `
    )
    .eq("id", dealId)
    .single();

  if (!deal) {
    throw new Error("Deal not found");
  }

  // Calculate factors
  interface DealWithRelations extends Deal {
    contact?: unknown;
    company?: { size?: string };
    activities?: { count: number }[];
  }
  const factors = await calculateScoringFactors(deal as DealWithRelations);

  // Build prompt with factors
  const prompt = buildScoringPrompt(deal as Deal, factors);

  try {
    const { text } = await generateText({
      model: openai("gpt-4o"),
      prompt,
      maxTokens: 200,
    } as Parameters<typeof generateText>[0]);

    // Parse score and rationale from AI response
    const scoreMatch = text.match(/score[:\s]+(\d+)/i);
    const score = scoreMatch
      ? parseInt(scoreMatch[1], 10)
      : calculateScoreFromFactors(factors);

    const rationale = text.includes("rationale")
      ? text.split("rationale")[1]?.trim() || text
      : text;

    return {
      score: Math.max(0, Math.min(100, score)),
      rationale: rationale.substring(0, 500),
      factors,
    };
  } catch (error) {
    console.error("AI scoring error:", error);
    // Fallback to factor-based scoring
    return {
      score: calculateScoreFromFactors(factors),
      rationale: "Scored based on historical data and deal characteristics",
      factors,
    };
  }
}

/**
 * Calculate scoring factors from deal data
 */
interface DealWithRelations extends Deal {
  contact?: unknown;
  company?: { size?: string };
  activities?: { count: number }[];
}
async function calculateScoringFactors(deal: DealWithRelations): Promise<ScoringFactors> {
  const supabase = await createServerSupabaseClient();
  const now = new Date();
  const dealCreated = new Date(deal.created_at);
  const dealAge = Math.floor(
    (now.getTime() - dealCreated.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Activity count
  const { count: activityCount } = await supabase
    .from("activities")
    .select("*", { count: "exact", head: true })
    .eq("deal_id", deal.id);

  // Stage progress (0-1)
  const { data: stages } = await supabase
    .from("pipeline_stages")
    .select("id, position")
    .eq("organization_id", deal.organization_id)
    .order("position");

  const currentStage = stages?.find((s) => s.id === deal.stage_id);
  const stageProgress =
    stages && currentStage
      ? currentStage.position / Math.max(stages.length - 1, 1)
      : 0.5;

  // Contact engagement (based on activities)
  const contactEngagement = Math.min(
    (activityCount || 0) / 10,
    1
  ); // Normalize to 0-1

  // Company size factor
  const companySize =
    deal.company?.size === "enterprise"
      ? 1.0
      : deal.company?.size === "large"
      ? 0.8
      : deal.company?.size === "medium"
      ? 0.6
      : 0.4;

  // Historical win rate for similar deals
  const { data: similarDeals } = await supabase
    .from("deals")
    .select("closed_won")
    .eq("organization_id", deal.organization_id)
    .eq("stage_id", deal.stage_id)
    .not("closed_at", "is", null)
    .limit(100);

  const historicalWinRate =
    similarDeals && similarDeals.length > 0
      ? similarDeals.filter((d) => d.closed_won).length / similarDeals.length
      : 0.5;

  return {
    dealAge: Math.min(dealAge / 90, 1), // Normalize to 0-1 (90 days = 1.0)
    activityCount: activityCount || 0,
    stageProgress,
    contactEngagement,
    companySize,
    historicalWinRate,
  };
}

/**
 * Build prompt for AI scoring
 */
function buildScoringPrompt(deal: Deal, factors: ScoringFactors): string {
  return `You are an expert sales analyst. Score this deal from 0-100 based on the following factors:

Deal Information:
- Name: ${deal.name}
- Value: €${deal.value}
- Stage: ${deal.stage_id ? "In pipeline" : "New"}
- Probability: ${deal.probability}%
- Days since creation: ${Math.floor(
    (new Date().getTime() - new Date(deal.created_at).getTime()) /
      (1000 * 60 * 60 * 24)
  )}

Scoring Factors:
- Deal Age Factor: ${(factors.dealAge * 100).toFixed(0)}% (newer is better)
- Activity Count: ${factors.activityCount} activities
- Stage Progress: ${(factors.stageProgress * 100).toFixed(0)}%
- Contact Engagement: ${(factors.contactEngagement * 100).toFixed(0)}%
- Company Size Factor: ${(factors.companySize * 100).toFixed(0)}%
- Historical Win Rate: ${(factors.historicalWinRate * 100).toFixed(0)}%

Provide a score (0-100) and a brief 1-2 sentence rationale. Format:
Score: [number]
Rationale: [explanation]`;
}

/**
 * Calculate score from factors (fallback method)
 */
function calculateScoreFromFactors(factors: ScoringFactors): number {
  // Weighted scoring
  const weights = {
    dealAge: 0.1, // Newer deals score higher
    activityCount: 0.2, // More activity = higher score
    stageProgress: 0.25, // Further in pipeline = higher score
    contactEngagement: 0.15, // More engagement = higher score
    companySize: 0.1, // Larger companies = higher score
    historicalWinRate: 0.2, // Historical performance
  };

  const score =
    (1 - factors.dealAge) * weights.dealAge * 100 +
    Math.min(factors.activityCount / 10, 1) * weights.activityCount * 100 +
    factors.stageProgress * weights.stageProgress * 100 +
    factors.contactEngagement * weights.contactEngagement * 100 +
    factors.companySize * weights.companySize * 100 +
    factors.historicalWinRate * weights.historicalWinRate * 100;

  return Math.round(Math.max(0, Math.min(100, score)));
}

/**
 * Batch score multiple deals (for scheduled jobs)
 */
export async function batchScoreDeals(
  organizationId: string,
  dealIds?: string[]
): Promise<void> {
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("deals")
    .select("id")
    .eq("organization_id", organizationId)
    .is("closed_at", null); // Only score open deals

  if (dealIds && dealIds.length > 0) {
    query = query.in("id", dealIds);
  }

  const { data: deals } = await query;

  if (!deals || deals.length === 0) {
    return;
  }

  // Score deals in batches of 10
  for (let i = 0; i < deals.length; i += 10) {
    const batch = deals.slice(i, i + 10);
    await Promise.all(
      batch.map(async (deal) => {
        try {
          const result = await scoreDeal(deal.id);
          await supabase
            .from("deals")
            .update({
              score: result.score,
              score_rationale: result.rationale,
              score_updated_at: new Date().toISOString(),
            })
            .eq("id", deal.id);

          // Save scoring history
          await supabase.from("deal_scoring_history").insert({
            deal_id: deal.id,
            score: result.score,
            rationale: result.rationale,
            factors: result.factors,
          });
        } catch (error) {
          console.error(`Failed to score deal ${deal.id}:`, error);
        }
      })
    );
  }
}

