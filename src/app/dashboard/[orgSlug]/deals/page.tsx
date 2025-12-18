// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth/getCurrentOrg";
import { getDeals } from "@/lib/db/deals";
import { getPipelineStages } from "@/lib/db/pipeline";
import DealsClient from "./deals-client";

export default async function DealsPage({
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

  // Fetch pipeline stages
  const stages = await getPipelineStages(orgContext.organization.id);

  // Fetch deals
  const { deals } = await getDeals({
    organizationId: orgContext.organization.id,
  });

  return (
    <DealsClient
      initialStages={stages}
      initialDeals={deals}
      organizationId={orgContext.organization.id}
      organizationPlan={orgContext.organization.plan}
    />
  );
}


