// Architected by Ayman Dakir (aymandakir) – 2025-12
// Server-side plan limit checking

import { PLAN_LIMITS, getPlanLimits, hasFeature, type PlanLimits } from "./plans-client";

export { PLAN_LIMITS, getPlanLimits, hasFeature, type PlanLimits };

/**
 * Check if organization can perform an action based on plan limits.
 * 
 * This function must be called server-side only. It checks:
 * - Seat limits (current seats vs max_seats)
 * - Deal limits (current deal count vs max_deals)
 * - Contact limits (current contact count vs max_contacts)
 * - AI scoring limits (monthly usage vs max_ai_scoring_per_month)
 * 
 * Returns { allowed: true } if within limits, or { allowed: false, reason: "..." } if limit exceeded.
 * 
 * @param organizationId - UUID of the organization
 * @param limit - Type of limit to check: "seats" | "deals" | "contacts" | "ai_scoring"
 * @returns Promise resolving to { allowed: boolean, reason?: string }
 * 
 * @example
 * ```ts
 * const check = await checkPlanLimit(orgId, "deals");
 * if (!check.allowed) {
 *   throw new Error(check.reason);
 * }
 * ```
 */
export async function checkPlanLimit(
  organizationId: string,
  limit: "seats" | "deals" | "contacts" | "ai_scoring"
): Promise<{ allowed: boolean; reason?: string }> {
  // Dynamic import to avoid client-side bundling
  const { createServerSupabaseClient } = await import("../supabase/server");
  const { getOrganizationById } = await import("../db/organizations");
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { allowed: false, reason: "Not authenticated" };
  }

  const org = await getOrganizationById(organizationId, user.id);
  if (!org) {
    return { allowed: false, reason: "Organization not found" };
  }

  const limits = PLAN_LIMITS[org.plan];

  switch (limit) {
    case "seats":
      if (org.seats >= limits.max_seats) {
        return {
          allowed: false,
          reason: `Plan limit reached: ${limits.max_seats} seats`,
        };
      }
      break;

    case "deals":
      if (limits.max_deals === -1) {
        return { allowed: true };
      }
      const { count: dealsCount } = await supabase
        .from("deals")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId);
      if ((dealsCount || 0) >= limits.max_deals) {
        return {
          allowed: false,
          reason: `Plan limit reached: ${limits.max_deals} deals`,
        };
      }
      break;

    case "contacts":
      if (limits.max_contacts === -1) {
        return { allowed: true };
      }
      const { count: contactsCount } = await supabase
        .from("contacts")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId);
      if ((contactsCount || 0) >= limits.max_contacts) {
        return {
          allowed: false,
          reason: `Plan limit reached: ${limits.max_contacts} contacts`,
        };
      }
      break;

    case "ai_scoring":
      // Check monthly usage
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const { data: usage } = await supabase
        .from("subscription_usage")
        .select("ai_scoring_calls")
        .eq("organization_id", organizationId)
        .gte("period_start", monthStart.toISOString())
        .single();

      const callsThisMonth = usage?.ai_scoring_calls || 0;
      if (
        limits.max_ai_scoring_per_month !== -1 &&
        callsThisMonth >= limits.max_ai_scoring_per_month
      ) {
        return {
          allowed: false,
          reason: `Monthly AI scoring limit reached: ${limits.max_ai_scoring_per_month} calls`,
        };
      }
      break;
  }

  return { allowed: true };
}

