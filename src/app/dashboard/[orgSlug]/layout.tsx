// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Users, Building2, BarChart3, Settings, Menu } from "lucide-react";
import { getCurrentOrg } from "@/lib/auth/getCurrentOrg";
import { getUserOrganizations } from "@/lib/db/organizations";
import { OrgSwitcher } from "@/components/org/org-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function OrgDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;

  console.log("[OrgLayout] Loading layout for org:", orgSlug);
  
  let orgContext;
  try {
    orgContext = await getCurrentOrg(orgSlug);
    console.log("[OrgLayout] Successfully loaded org context:", orgContext.organization.name);
  } catch (error) {
    console.error("[OrgLayout] Failed to get org context:", error);
    // Log the specific error to help debug
    if (error instanceof Error) {
      console.error("[OrgLayout] Error message:", error.message);
      console.error("[OrgLayout] Error stack:", error.stack);
    }
    redirect("/login");
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const userOrgs = user ? await getUserOrganizations(user.id) : [];

  const navItems = [
    { name: "Overview", href: `/dashboard/${orgSlug}`, icon: LayoutDashboard },
    { name: "Deals", href: `/dashboard/${orgSlug}/deals`, icon: Users },
    { name: "Contacts", href: `/dashboard/${orgSlug}/contacts`, icon: Building2 },
    { name: "Analytics", href: `/dashboard/${orgSlug}/analytics`, icon: BarChart3 },
    { name: "Settings", href: `/dashboard/${orgSlug}/settings`, icon: Settings },
  ];

  const planBadgeColor =
    orgContext.organization.plan === "enterprise"
      ? "bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/30"
      : orgContext.organization.plan === "pro"
      ? "bg-primary/20 text-primary border-primary/30"
      : orgContext.organization.plan === "starter"
      ? "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30"
      : "bg-muted text-muted-foreground border-border/30";

  const userInitials = orgContext.user.email
    ?.split("@")[0]
    .substring(0, 2)
    .toUpperCase() || "U";

  const isDemoOrg = orgContext.organization.slug === "demo-company";

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden w-64 border-r border-sidebar-border/50 bg-sidebar/80 backdrop-blur-xl md:block">
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center border-b border-sidebar-border/50 px-6">
            <h1 className="text-lg font-semibold tracking-tight text-sidebar-foreground">
              CRM Dashboard
            </h1>
          </div>
          {isDemoOrg && (
            <div className="border-b border-sidebar-border/50 bg-yellow-500/10 px-6 py-2">
              <div className="flex items-center gap-2 text-xs font-medium text-yellow-700 dark:text-yellow-400">
                <span className="h-2 w-2 rounded-full bg-yellow-500" aria-hidden="true" />
                Demo Workspace
              </div>
            </div>
          )}
          <nav className="flex-1 space-y-1 p-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.name} href={item.href}>
                  <Icon className="h-5 w-5" />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="flex h-16 items-center justify-between border-b border-border/50 bg-card/80 backdrop-blur-xl px-4 md:px-6">
          <div className="flex items-center gap-4">
            <button className="md:hidden transition-colors hover:text-accent-foreground">
              <Menu className="h-5 w-5" />
            </button>
            <OrgSwitcher currentOrg={orgContext.organization} userOrgs={userOrgs} />
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isDemoOrg && (
              <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-medium text-yellow-700 dark:text-yellow-400 backdrop-blur-sm">
                Demo
              </span>
            )}
            <span
              className={`rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-sm transition-all ${planBadgeColor}`}
            >
              {orgContext.organization.plan.charAt(0).toUpperCase() + orgContext.organization.plan.slice(1)}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/90 text-xs font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary hover:shadow-md">
              {userInitials}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-background to-accent-soft/5 p-4 md:p-6">
          {children}
        </main>

        {/* Footer with attribution */}
        <footer className="border-t border-border/50 bg-card/80 backdrop-blur-xl px-4 py-2 text-xs text-muted-foreground flex justify-between">
          <span>Enterprise CRM Dashboard</span>
          <span>Built by Ayman Dakir · github.com/aymandakir</span>
        </footer>
      </div>
    </div>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-all duration-200 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground hover:translate-x-0.5"
    >
      {children}
    </Link>
  );
}


