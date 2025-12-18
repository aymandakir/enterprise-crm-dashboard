// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { createAdminSupabaseClient } from "../supabase/server";
import type { CompanyPlan } from "./schema";

const DEMO_COMPANIES = [
  {
    name: "Alpha Agency",
    slug: "alpha-agency",
    plan: "starter" as CompanyPlan,
  },
  {
    name: "Beta Media",
    slug: "beta-media",
    plan: "pro" as CompanyPlan,
  },
  {
    name: "Gamma Consulting",
    slug: "gamma-consulting",
    plan: "starter" as CompanyPlan,
  },
];

/**
 * Seeds demo companies and users for development
 * Call this on first dashboard load in development mode
 */
export async function seedDemoData() {
  const supabase = createAdminSupabaseClient();

  // Check if companies already exist
  const { data: existingCompanies } = await supabase
    .from("companies")
    .select("slug");

  const existingSlugs = new Set(existingCompanies?.map((c) => c.slug) || []);

  // Create companies
  for (const company of DEMO_COMPANIES) {
    if (existingSlugs.has(company.slug)) {
      continue;
    }

    const { data: newCompany, error: companyError } = await supabase
      .from("companies")
      .insert({
        name: company.name,
        slug: company.slug,
        plan: company.plan,
      })
      .select()
      .single();

    if (companyError) {
      // If company already exists, that's fine - skip it
      if (companyError.code === '23505') { // Unique violation
        console.log(`Company ${company.slug} already exists, skipping...`);
        continue;
      }
      console.error(`Failed to create company ${company.slug}:`, companyError.message || companyError);
      continue;
    }

    if (!newCompany) {
      console.error(`Failed to create company ${company.slug}: No data returned`);
      continue;
    }

    // Create default pipeline stages
    const defaultStages = [
      { name: "New", position: 0 },
      { name: "Contacted", position: 1 },
      { name: "Qualified", position: 2 },
      { name: "Proposal", position: 3 },
      { name: "Closed Won", position: 4 },
      { name: "Closed Lost", position: 5 },
    ];

    await supabase.from("pipeline_stages").insert(
      defaultStages.map((stage) => ({
        company_id: newCompany.id,
        name: stage.name,
        position: stage.position,
      }))
    );

    // Create demo user (profile will be created when user signs up)
    // For now, we'll create a placeholder profile that can be linked later
    console.log(`Created company: ${company.name} (${company.slug})`);
  }

  return { success: true };
}

