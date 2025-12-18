// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getUserOrganizations } from "@/lib/db/organizations";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  try {
    // Get user's organizations
    const userOrgs = await getUserOrganizations(user.id);

    if (userOrgs.length === 0) {
      redirect("/login");
    }

    // If accessing /dashboard directly, redirect to first org
    // Otherwise, children will handle the org-scoped routes
    return <>{children}</>;
  } catch (error) {
    // If new schema doesn't exist, fall back to old routes
    // The old routes will handle the legacy schema
    return <>{children}</>;
  }
}
