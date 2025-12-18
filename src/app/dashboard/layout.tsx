// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutDashboard, Users, BarChart3, Settings, Menu } from "lucide-react";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { seedDemoData } from "@/lib/db/seedDemoData";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Seed demo data in development (only if tables exist and service role key is available)
  if (process.env.NODE_ENV === "development" && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      await seedDemoData();
    } catch (error) {
      // Ignore seeding errors - RLS might block it or tables might not exist yet
      // This is expected if running without service role key
    }
  }

  let userCompany;
  try {
    userCompany = await getCurrentUserCompany();
  } catch {
    redirect("/login");
  }

  const navItems = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { name: "Leads", href: "/dashboard/leads", icon: Users },
    { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  const planBadgeColor =
    userCompany.company.plan === "pro"
      ? "bg-primary text-primary-foreground"
      : "bg-muted text-muted-foreground";

  const userInitials = userCompany.user.email
    ?.split("@")[0]
    .substring(0, 2)
    .toUpperCase() || "U";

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
            <h2 className="text-lg font-semibold tracking-tight text-card-foreground">
              {userCompany.company.name}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${planBadgeColor}`}
            >
              Plan: {userCompany.company.plan === "pro" ? "Pro" : "Starter"}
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
