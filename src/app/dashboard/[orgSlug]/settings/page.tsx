// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth/getCurrentOrg";
import SettingsClient from "./settings-client";

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ upgraded?: string }>;
}) {
  const { orgSlug } = await params;

  let orgContext;
  try {
    orgContext = await getCurrentOrg(orgSlug);
  } catch {
    redirect("/login");
  }

  // Handle upgrade success
  const params_ = await searchParams;
  if (params_?.upgraded === "true") {
    // Refresh org context
    orgContext = await getCurrentOrg(orgSlug);
  }

  return (
    <SettingsClient
      organization={orgContext.organization}
      userRole={orgContext.role}
    />
  );
}


