// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getUserOrganizations } from "@/lib/db/organizations";

export default async function AnalyticsPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const userOrgs = await getUserOrganizations(user.id);
  if (userOrgs.length === 0) {
    redirect("/login");
  }

  redirect(`/dashboard/${userOrgs[0].slug}/analytics`);
}
