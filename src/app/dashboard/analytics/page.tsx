// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { getLeadsByCompany } from "@/lib/db/leads";
import { getPipelineStages } from "@/lib/db/pipeline";
import AnalyticsClient from "./analytics-client";

export default async function AnalyticsPage() {
  let userCompany;
  try {
    userCompany = await getCurrentUserCompany();
  } catch {
    redirect("/login");
  }

  // Use centralized DB access functions
  const leads = await getLeadsByCompany(userCompany.company.id);
  const stages = await getPipelineStages(userCompany.company.id);

  return (
    <AnalyticsClient
      leads={leads || []}
      stages={stages || []}
      companyPlan={userCompany.company.plan}
    />
  );
}

