// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getUserOrganizations } from "@/lib/db/organizations";

export default async function DashboardPage() {
  console.log("[Dashboard] Loading dashboard page...");
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    console.log("[Dashboard] No user, redirecting to login");
    redirect("/login");
  }

  console.log("[Dashboard] User authenticated:", user.id);

  try {
    // Get user's organizations
    console.log("[Dashboard] Fetching user organizations...");
    const userOrgs = await getUserOrganizations(user.id);
    console.log("[Dashboard] User organizations:", userOrgs.length);

    if (userOrgs.length === 0) {
      console.log("[Dashboard] No organizations found, attempting to create demo org...");
      // No orgs - try to create demo org automatically
      try {
        const { seedDemoOrganization } = await import("@/lib/db/seed-demo");
        await seedDemoOrganization(user.id);
        console.log("[Dashboard] Demo org created, refreshing organizations...");
        // Refresh orgs
        const refreshedOrgs = await getUserOrganizations(user.id);
        console.log("[Dashboard] Refreshed orgs:", refreshedOrgs.length);
        if (refreshedOrgs.length > 0) {
          console.log("[Dashboard] Redirecting to org:", refreshedOrgs[0].slug);
          redirect(`/dashboard/${refreshedOrgs[0].slug}`);
        }
      } catch (error) {
        console.error("[Dashboard] Failed to auto-create demo org:", error);
        // If org creation fails, show error page instead of redirecting to login
        // This prevents infinite redirect loops
        throw new Error("No organization found and failed to create one. Please contact support.");
      }
      // If still no orgs after trying to create, redirect to login with message
      // But only if we haven't already tried (check via query param)
      console.log("[Dashboard] Still no orgs, redirecting to login with error");
      redirect("/login?error=no_org");
    }

    // Redirect to first org's dashboard
    console.log("[Dashboard] Redirecting to org dashboard:", userOrgs[0].slug);
    redirect(`/dashboard/${userOrgs[0].slug}`);
  } catch {
    // If new schema doesn't exist, use old dashboard
    // Import and use old dashboard component
    const { getCurrentUserCompany } = await import("@/lib/auth/getCurrentUserCompany");
    try {
      await getCurrentUserCompany();
      // Redirect to old-style dashboard (which will show old data)
      // For now, just show a migration message
      redirect("/login?migration=required");
    } catch {
      redirect("/login");
    }
  }
}
