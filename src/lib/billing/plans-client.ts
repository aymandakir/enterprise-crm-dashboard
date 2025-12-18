// Architected by Ayman Dakir (aymandakir) – 2025-12
// Client-safe plan limits (no server dependencies)

import type { OrganizationPlan } from "../validation/v2";

export interface PlanLimits {
  max_seats: number;
  max_deals: number;
  max_contacts: number;
  max_ai_scoring_per_month: number;
  features: {
    ai_scoring: boolean;
    advanced_analytics: boolean;
    custom_pipeline: boolean;
    api_access: boolean;
    white_label: boolean;
  };
}

export const PLAN_LIMITS: Record<OrganizationPlan, PlanLimits> = {
  free: {
    max_seats: 1,
    max_deals: 50,
    max_contacts: 100,
    max_ai_scoring_per_month: 100,
    features: {
      ai_scoring: true,
      advanced_analytics: false,
      custom_pipeline: false,
      api_access: false,
      white_label: false,
    },
  },
  starter: {
    max_seats: 5,
    max_deals: 500,
    max_contacts: 1000,
    max_ai_scoring_per_month: 1000,
    features: {
      ai_scoring: true,
      advanced_analytics: true,
      custom_pipeline: true,
      api_access: false,
      white_label: false,
    },
  },
  pro: {
    max_seats: 20,
    max_deals: 5000,
    max_contacts: 10000,
    max_ai_scoring_per_month: 10000,
    features: {
      ai_scoring: true,
      advanced_analytics: true,
      custom_pipeline: true,
      api_access: true,
      white_label: false,
    },
  },
  enterprise: {
    max_seats: 100,
    max_deals: -1, // unlimited
    max_contacts: -1, // unlimited
    max_ai_scoring_per_month: -1, // unlimited
    features: {
      ai_scoring: true,
      advanced_analytics: true,
      custom_pipeline: true,
      api_access: true,
      white_label: true,
    },
  },
};

export function getPlanLimits(plan: OrganizationPlan): PlanLimits {
  return PLAN_LIMITS[plan];
}

export function hasFeature(
  plan: OrganizationPlan,
  feature: keyof PlanLimits["features"]
): boolean {
  return PLAN_LIMITS[plan].features[feature];
}


