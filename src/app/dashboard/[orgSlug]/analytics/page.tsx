// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth/getCurrentOrg";
import { getDeals } from "@/lib/db/deals";
import { getPipelineStages } from "@/lib/db/pipeline";
import AnalyticsClient from "./analytics-client";

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;

  let orgContext;
  try {
    orgContext = await getCurrentOrg(orgSlug);
  } catch {
    redirect("/login");
  }

  // Fetch deals and stages
  const { deals } = await getDeals({
    organizationId: orgContext.organization.id,
  });
  const stages = await getPipelineStages(orgContext.organization.id);

  return (
    <AnalyticsClient
      deals={deals}
      stages={stages}
      organizationPlan={orgContext.organization.plan}
    />
  );
}


