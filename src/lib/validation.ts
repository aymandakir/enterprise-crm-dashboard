// Architected by Ayman Dakir (aymandakir) – 2025-12

import { z } from "zod";

// Company Plan
export const companyPlanSchema = z.enum(["starter", "pro"]);
export type CompanyPlan = z.infer<typeof companyPlanSchema>;

// Profile Role
export const profileRoleSchema = z.enum(["admin", "member"]);
export type ProfileRole = z.infer<typeof profileRoleSchema>;

// Company Schema
export const companySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  plan: companyPlanSchema,
  created_at: z.string().datetime(),
});

export const createCompanySchema = companySchema.omit({ id: true, created_at: true });
export const updateCompanySchema = companySchema.partial().omit({ id: true, created_at: true });

export type Company = z.infer<typeof companySchema>;
export type CreateCompany = z.infer<typeof createCompanySchema>;
export type UpdateCompany = z.infer<typeof updateCompanySchema>;

// Profile Schema
export const profileSchema = z.object({
  id: z.string().uuid(),
  company_id: z.string().uuid(),
  role: profileRoleSchema,
  created_at: z.string().datetime(),
});

export const createProfileSchema = profileSchema.omit({ id: true, created_at: true });
export type Profile = z.infer<typeof profileSchema>;
export type CreateProfile = z.infer<typeof createProfileSchema>;

// Pipeline Stage Schema
export const pipelineStageSchema = z.object({
  id: z.string().uuid(),
  company_id: z.string().uuid(),
  name: z.string().min(1).max(100),
  position: z.number().int().min(0),
  created_at: z.string().datetime(),
});

export const createPipelineStageSchema = pipelineStageSchema.omit({ id: true, created_at: true });
export const updatePipelineStageSchema = pipelineStageSchema.partial().omit({ id: true, company_id: true, created_at: true });

export type PipelineStage = z.infer<typeof pipelineStageSchema>;
export type CreatePipelineStage = z.infer<typeof createPipelineStageSchema>;
export type UpdatePipelineStage = z.infer<typeof updatePipelineStageSchema>;

// Lead Schema
export const leadSchema = z.object({
  id: z.string().uuid(),
  company_id: z.string().uuid(),
  stage_id: z.string().uuid(),
  name: z.string().min(1).max(255),
  email: z.string().email().max(255),
  company_name: z.string().min(1).max(255),
  value_eur: z.number().min(0).default(0),
  source: z.string().max(255).nullable(),
  notes: z.string().nullable(),
  score: z.number().int().min(0).max(100).default(50),
  score_rationale: z.string().nullable(),
  last_contacted_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const createLeadSchema = z.object({
  name: z.string().min(1).max(255),
  email: z.string().email().max(255),
  company_name: z.string().min(1).max(255),
  stage_id: z.string().uuid(),
  value_eur: z.number().min(0).optional().default(0),
  source: z.string().max(255).optional().default(""),
  notes: z.string().nullable().optional(),
  last_contacted_at: z.string().datetime().nullable().optional(),
});

export const updateLeadSchema = leadSchema.partial().omit({ 
  id: true, 
  company_id: true, 
  created_at: true 
}).extend({
  stage_id: z.string().uuid().optional(),
  value_eur: z.number().min(0).optional(),
});

export type Lead = z.infer<typeof leadSchema>;
export type CreateLead = z.infer<typeof createLeadSchema>;
export type UpdateLead = z.infer<typeof updateLeadSchema>;

// Lead Scoring Input Schema
export const scoreLeadInputSchema = z.object({
  name: z.string().min(1),
  company_name: z.string().min(1),
  source: z.string().optional().default(""),
  notes: z.string().nullable().optional(),
  email: z.string().email().optional(),
});

export type ScoreLeadInput = z.infer<typeof scoreLeadInputSchema>;

