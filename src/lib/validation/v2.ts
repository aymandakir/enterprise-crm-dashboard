// Architected by Ayman Dakir (aymandakir) – 2025-12
// Enhanced validation schemas for production SaaS

import { z } from "zod";

// ============================================================================
// ORGANIZATIONS
// ============================================================================
export const organizationPlanSchema = z.enum(["free", "starter", "pro", "enterprise"]);
export type OrganizationPlan = z.infer<typeof organizationPlanSchema>;

export const subscriptionStatusSchema = z.enum([
  "active",
  "trialing",
  "past_due",
  "canceled",
  "incomplete",
]);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

export const organizationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  plan: organizationPlanSchema,
  stripe_customer_id: z.string().nullable(),
  stripe_subscription_id: z.string().nullable(),
  subscription_status: subscriptionStatusSchema,
  trial_ends_at: z.string().datetime().nullable(),
  seats: z.number().int().min(1),
  max_seats: z.number().int().min(1),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export type Organization = z.infer<typeof organizationSchema>;

// ============================================================================
// ORGANIZATION MEMBERS
// ============================================================================
export const memberRoleSchema = z.enum(["owner", "admin", "member", "viewer"]);
export type MemberRole = z.infer<typeof memberRoleSchema>;

export const organizationMemberSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  user_id: z.string().uuid(),
  role: memberRoleSchema,
  invited_by: z.string().uuid().nullable(),
  joined_at: z.string().datetime(),
  created_at: z.string().datetime(),
});

export type OrganizationMember = z.infer<typeof organizationMemberSchema>;

// ============================================================================
// COMPANIES
// ============================================================================
export const companySizeSchema = z.enum(["small", "medium", "large", "enterprise"]);
export type CompanySize = z.infer<typeof companySizeSchema>;

export const companySchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  name: z.string().min(1).max(255),
  website: z.string().url().nullable(),
  industry: z.string().max(100).nullable(),
  size: companySizeSchema.nullable(),
  annual_revenue: z.number().nullable(),
  address: z.string().nullable(),
  city: z.string().max(100).nullable(),
  country: z.string().max(100).nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const createCompanySchema = companySchema.omit({
  id: true,
  organization_id: true,
  created_at: true,
  updated_at: true,
});

export const updateCompanySchema = createCompanySchema.partial();

export type Company = z.infer<typeof companySchema>;
export type CreateCompany = z.infer<typeof createCompanySchema>;
export type UpdateCompany = z.infer<typeof updateCompanySchema>;

// ============================================================================
// CONTACTS
// ============================================================================
export const contactSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  email: z.string().email().max(255).nullable(),
  phone: z.string().max(50).nullable(),
  job_title: z.string().max(100).nullable(),
  company_id: z.string().uuid().nullable(),
  owner_id: z.string().uuid().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const createContactSchema = contactSchema.omit({
  id: true,
  organization_id: true,
  created_at: true,
  updated_at: true,
});

export const updateContactSchema = createContactSchema.partial();

export type Contact = z.infer<typeof contactSchema>;
export type CreateContact = z.infer<typeof createContactSchema>;
export type UpdateContact = z.infer<typeof updateContactSchema>;

// ============================================================================
// PIPELINE STAGES
// ============================================================================
export const pipelineStageSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  name: z.string().min(1).max(100),
  position: z.number().int().min(0),
  is_closed: z.boolean().default(false),
  is_won: z.boolean().default(false),
  probability: z.number().int().min(0).max(100).default(0),
  created_at: z.string().datetime(),
});

export const createPipelineStageSchema = pipelineStageSchema.omit({
  id: true,
  organization_id: true,
  created_at: true,
});

export const updatePipelineStageSchema = pipelineStageSchema
  .partial()
  .omit({ id: true, organization_id: true, created_at: true });

export type PipelineStage = z.infer<typeof pipelineStageSchema>;
export type CreatePipelineStage = z.infer<typeof createPipelineStageSchema>;
export type UpdatePipelineStage = z.infer<typeof updatePipelineStageSchema>;

// ============================================================================
// DEALS
// ============================================================================
export const dealSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  name: z.string().min(1).max(255),
  contact_id: z.string().uuid().nullable(),
  company_id: z.string().uuid().nullable(),
  stage_id: z.string().uuid().nullable(),
  owner_id: z.string().uuid().nullable(),
  value: z.number().min(0).default(0),
  currency: z.string().default("EUR"),
  probability: z.number().int().min(0).max(100).default(0),
  expected_close_date: z.string().date().nullable(),
  source: z.string().max(255).nullable(),
  score: z.number().int().min(0).max(100).default(50),
  score_rationale: z.string().nullable(),
  score_updated_at: z.string().datetime().nullable(),
  last_activity_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  closed_at: z.string().datetime().nullable(),
  closed_won: z.boolean().default(false),
});

export const createDealSchema = dealSchema.omit({
  id: true,
  organization_id: true,
  score: true,
  score_rationale: true,
  score_updated_at: true,
  last_activity_at: true,
  created_at: true,
  updated_at: true,
  closed_at: true,
  closed_won: true,
});

export const updateDealSchema = dealSchema
  .partial()
  .omit({ id: true, organization_id: true, created_at: true });

export type Deal = z.infer<typeof dealSchema>;
export type CreateDeal = z.infer<typeof createDealSchema>;
export type UpdateDeal = z.infer<typeof updateDealSchema>;

// ============================================================================
// ACTIVITIES
// ============================================================================
export const activityTypeSchema = z.enum([
  "call",
  "email",
  "meeting",
  "note",
  "task",
  "stage_change",
  "score_update",
  "created",
  "updated",
]);

export type ActivityType = z.infer<typeof activityTypeSchema>;

export const activitySchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  deal_id: z.string().uuid().nullable(),
  contact_id: z.string().uuid().nullable(),
  user_id: z.string().uuid(),
  type: activityTypeSchema,
  title: z.string().min(1).max(255),
  description: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).default({}),
  occurred_at: z.string().datetime(),
  created_at: z.string().datetime(),
});

export const createActivitySchema = activitySchema.omit({
  id: true,
  organization_id: true,
  created_at: true,
});

export type Activity = z.infer<typeof activitySchema>;
export type CreateActivity = z.infer<typeof createActivitySchema>;

// ============================================================================
// DEAL SCORING
// ============================================================================
export const dealScoringHistorySchema = z.object({
  id: z.string().uuid(),
  deal_id: z.string().uuid(),
  score: z.number().int().min(0).max(100),
  rationale: z.string().nullable(),
  factors: z.record(z.string(), z.unknown()).default({}),
  model_version: z.string().default("v1"),
  calculated_at: z.string().datetime(),
});

export type DealScoringHistory = z.infer<typeof dealScoringHistorySchema>;

// ============================================================================
// ANALYTICS
// ============================================================================
export const analyticsEventSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  event_type: z.string(),
  deal_id: z.string().uuid().nullable(),
  user_id: z.string().uuid().nullable(),
  metadata: z.record(z.string(), z.unknown()).default({}),
  occurred_at: z.string().datetime(),
});

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>;

// ============================================================================
// BILLING
// ============================================================================
export const subscriptionSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  stripe_subscription_id: z.string(),
  stripe_customer_id: z.string(),
  status: subscriptionStatusSchema,
  plan: organizationPlanSchema,
  current_period_start: z.string().datetime(),
  current_period_end: z.string().datetime(),
  cancel_at_period_end: z.boolean().default(false),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export type Subscription = z.infer<typeof subscriptionSchema>;

export const subscriptionUsageSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  period_start: z.string().datetime(),
  period_end: z.string().datetime(),
  seats_used: z.number().int().min(0),
  deals_count: z.number().int().min(0),
  contacts_count: z.number().int().min(0),
  ai_scoring_calls: z.number().int().min(0),
  created_at: z.string().datetime(),
});

export type SubscriptionUsage = z.infer<typeof subscriptionUsageSchema>;

