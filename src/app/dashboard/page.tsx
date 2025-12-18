// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getUserOrganizations } from "@/lib/db/organizations";

export default async function DashboardPage() {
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
      // No orgs - try to create demo org automatically
      try {
        const { seedDemoOrganization } = await import("@/lib/db/seed-demo");
        await seedDemoOrganization(user.id);
        // Refresh orgs
        const refreshedOrgs = await getUserOrganizations(user.id);
        if (refreshedOrgs.length > 0) {
          redirect(`/dashboard/${refreshedOrgs[0].slug}`);
        }
      } catch (error) {
        console.error("Failed to auto-create demo org:", error);
      }
      // If still no orgs, redirect to login with message
      redirect("/login?error=no_org");
    }

    // Redirect to first org's dashboard
    redirect(`/dashboard/${userOrgs[0].slug}`);
  } catch (error) {
    // If new schema doesn't exist, use old dashboard
    // Import and use old dashboard component
    const { getCurrentUserCompany } = await import("@/lib/auth/getCurrentUserCompany");
    try {
      const userCompany = await getCurrentUserCompany();
      // Redirect to old-style dashboard (which will show old data)
      // For now, just show a migration message
      redirect("/login?migration=required");
    } catch {
      redirect("/login");
    }
  }
}
