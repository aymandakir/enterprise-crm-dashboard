// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { getLeadsByCompany } from "@/lib/db/leads";
import { getPipelineStages } from "@/lib/db/pipeline";
import LeadsClient from "./leads-client";

export default async function LeadsPage() {
  let userCompany;
  try {
    userCompany = await getCurrentUserCompany();
  } catch {
    redirect("/login");
  }

  // Use centralized DB access functions
  const stages = await getPipelineStages(userCompany.company.id);
  const leads = await getLeadsByCompany(userCompany.company.id);

  return (
    <LeadsClient
      initialStages={stages || []}
      initialLeads={leads || []}
      companyPlan={userCompany.company.plan}
    />
  );
}

