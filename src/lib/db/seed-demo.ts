// Architected by Ayman Dakir (aymandakir) – 2025-12
// Demo Mode: Seed fake organization with sample data for quick demos

import { createServerSupabaseClient } from "../supabase/server";
import { createOrganization } from "./organizations";
import { createDeal } from "./deals";
import { createContact } from "./contacts";
import type { CreateContact } from "../validation/v2";
import { createCompany } from "./companies";
import { logger } from "../logger";

const DEMO_ORG_SLUG = "demo-company";
const DEMO_ORG_NAME = "Demo Company Inc.";

const SAMPLE_DEALS = [
  {
    name: "Enterprise Deal - TechCorp",
    value: 50000,
    source: "Website",
    notes: "High-value enterprise opportunity. Decision maker engaged.",
  },
  {
    name: "SMB Deal - StartupXYZ",
    value: 15000,
    source: "Referral",
    notes: "Fast-moving startup, needs quick implementation.",
  },
  {
    name: "Mid-Market - GrowthCo",
    value: 35000,
    source: "LinkedIn",
    notes: "Expanding company, evaluating multiple solutions.",
  },
  {
    name: "Enterprise Deal - GlobalInc",
    value: 75000,
    source: "Trade Show",
    notes: "Multi-year contract opportunity. Complex procurement.",
  },
  {
    name: "SMB Deal - LocalBiz",
    value: 8000,
    source: "Cold Outreach",
    notes: "Small business owner, price-sensitive.",
  },
];

const SAMPLE_CONTACTS = [
  {
    first_name: "Sarah",
    last_name: "Johnson",
    email: "sarah.johnson@techcorp.com",
    phone: "+1-555-0101",
    job_title: "VP of Sales",
  },
  {
    first_name: "Michael",
    last_name: "Chen",
    email: "mchen@startupxyz.com",
    phone: "+1-555-0102",
    job_title: "Founder & CEO",
  },
  {
    first_name: "Emily",
    last_name: "Rodriguez",
    email: "emily.r@growthco.com",
    phone: "+1-555-0103",
    job_title: "Director of Operations",
  },
  {
    first_name: "David",
    last_name: "Kim",
    email: "david.kim@globalinc.com",
    phone: "+1-555-0104",
    job_title: "CTO",
  },
];

const SAMPLE_COMPANIES = [
  {
    name: "TechCorp Industries",
    website: "https://techcorp.com",
    industry: "Technology",
    size: "enterprise" as const,
    annual_revenue: null,
    address: null,
    city: null,
    country: null,
  },
  {
    name: "StartupXYZ",
    website: "https://startupxyz.com",
    industry: "SaaS",
    size: "small" as const,
    annual_revenue: null,
    address: null,
    city: null,
    country: null,
  },
  {
    name: "GrowthCo Solutions",
    website: "https://growthco.com",
    industry: "Consulting",
    size: "medium" as const,
    annual_revenue: null,
    address: null,
    city: null,
    country: null,
  },
  {
    name: "GlobalInc",
    website: "https://globalinc.com",
    industry: "Manufacturing",
    size: "enterprise" as const,
    annual_revenue: null,
    address: null,
    city: null,
    country: null,
  },
];

/**
 * Create a demo organization with sample data
 * Useful for quick demos, portfolio showcases, or testing
 */
export async function seedDemoOrganization(userId: string): Promise<string> {
  const supabase = await createServerSupabaseClient();

  try {
    logger.info("Starting demo organization seeding", { userId, action: "seed_demo" });

    // Check if demo org already exists
    const { data: existingOrgs } = await supabase
      .from("organizations")
      .select("id, slug")
      .eq("slug", DEMO_ORG_SLUG)
      .limit(1);

    let orgId: string;

    if (existingOrgs && existingOrgs.length > 0) {
      orgId = existingOrgs[0].id;
      logger.info("Demo organization already exists, reusing", {
        userId,
        organizationId: orgId,
        action: "seed_demo",
      });
    } else {
      // Create demo organization
      const org = await createOrganization(DEMO_ORG_NAME, DEMO_ORG_SLUG, userId);
      orgId = org.id;

      // Update to Pro plan for demo
      await supabase
        .from("organizations")
        .update({ plan: "pro", max_seats: 10 })
        .eq("id", orgId);

      logger.info("Created demo organization", {
        userId,
        organizationId: orgId,
        action: "seed_demo",
      });
    }

    // Create pipeline stages
    const { data: existingStages } = await supabase
      .from("pipeline_stages")
      .select("id")
      .eq("organization_id", orgId)
      .limit(1);

    let stages: Array<{ id: string; name: string; position: number; probability: number }> = [];

    if (!existingStages || existingStages.length === 0) {
      const stageNames = [
        { name: "Qualification", position: 1, probability: 10 },
        { name: "Discovery", position: 2, probability: 25 },
        { name: "Proposal", position: 3, probability: 50 },
        { name: "Negotiation", position: 4, probability: 75 },
        { name: "Closed Won", position: 5, probability: 100, is_closed: true, is_won: true },
      ];

      for (const stage of stageNames) {
        const { data: stageData, error: stageError } = await supabase
          .from("pipeline_stages")
          .insert({
            organization_id: orgId,
            name: stage.name,
            position: stage.position,
            probability: stage.probability,
            is_closed: stage.is_closed || false,
            is_won: stage.is_won || false,
          })
          .select("id, probability")
          .single();

        if (!stageError && stageData) {
          stages.push({ 
            id: stageData.id, 
            name: stage.name, 
            position: stage.position,
            probability: stage.probability,
          });
        }
      }

      logger.info("Created pipeline stages", {
        userId,
        organizationId: orgId,
        count: stages.length,
        action: "seed_demo",
      });
    } else {
      const { data: allStages } = await supabase
        .from("pipeline_stages")
        .select("id, name, position, probability")
        .eq("organization_id", orgId)
        .order("position");

      if (allStages) {
        stages = allStages.map((s) => ({
          id: s.id,
          name: s.name,
          position: s.position,
          probability: s.probability || 0,
        }));
      }
    }

    // Create companies
    const companies: Array<{ id: string; name: string }> = [];
    for (const companyData of SAMPLE_COMPANIES) {
      const { data: existingCompany } = await supabase
        .from("companies")
        .select("id")
        .eq("organization_id", orgId)
        .eq("name", companyData.name)
        .limit(1);

      if (!existingCompany || existingCompany.length === 0) {
        const company = await createCompany(companyData, orgId);
        companies.push({ id: company.id, name: company.name });
      }
    }

    // Create contacts
    const contacts: Array<{ id: string; first_name: string; last_name: string }> = [];
    for (let i = 0; i < SAMPLE_CONTACTS.length; i++) {
      const contactData = SAMPLE_CONTACTS[i];
      const companyId = companies[i]?.id;

      const { data: existingContact } = await supabase
        .from("contacts")
        .select("id")
        .eq("organization_id", orgId)
        .eq("email", contactData.email)
        .limit(1);

      if (!existingContact || existingContact.length === 0) {
        const contactDataWithCompany: CreateContact = {
          first_name: contactData.first_name,
          last_name: contactData.last_name,
          email: contactData.email,
          phone: contactData.phone,
          job_title: contactData.job_title,
          company_id: companyId,
          owner_id: userId,
        };
        const contact = await createContact(contactDataWithCompany, orgId, userId);
        contacts.push({
          id: contact.id,
          first_name: contact.first_name,
          last_name: contact.last_name,
        });
      }
    }

    // Create deals
    const { data: existingDeals } = await supabase
      .from("deals")
      .select("id")
      .eq("organization_id", orgId)
      .limit(1);

    if (!existingDeals || existingDeals.length === 0) {
      for (let i = 0; i < SAMPLE_DEALS.length; i++) {
        const dealData = SAMPLE_DEALS[i];
        const stage = stages[i % stages.length];
        const contact = contacts[i]?.id;

        await createDeal(
          {
            name: dealData.name,
            value: dealData.value,
            currency: "USD",
            source: dealData.source || null,
            stage_id: stage.id,
            contact_id: contact,
            company_id: companies[i]?.id || null,
            owner_id: userId,
            probability: stage.probability || 0,
            expected_close_date: null,
          },
          orgId,
          userId
        );
      }

      logger.info("Created demo deals", {
        userId,
        organizationId: orgId,
        count: SAMPLE_DEALS.length,
        action: "seed_demo",
      });
    }

    logger.info("Demo organization seeding completed", {
      userId,
      organizationId: orgId,
      action: "seed_demo",
    });

    return orgId;
  } catch (error) {
    logger.error("Failed to seed demo organization", error, {
      userId,
      action: "seed_demo",
    });
    throw error;
  }
}

