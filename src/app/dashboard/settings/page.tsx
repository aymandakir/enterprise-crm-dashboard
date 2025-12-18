// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import SettingsClient from "./settings-client";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ upgraded?: string }>;
}) {
  let userCompany;
  try {
    userCompany = await getCurrentUserCompany();
  } catch {
    redirect("/login");
  }

  // Handle upgrade success
  const params = await searchParams;
  if (params?.upgraded === "true") {
    const supabase = await createServerSupabaseClient();
    await supabase
      .from("companies")
      .update({ plan: "pro" })
      .eq("id", userCompany.company.id);
    
    // Refresh company data
    userCompany = await getCurrentUserCompany();
  }

  return <SettingsClient company={userCompany.company} />;
}

