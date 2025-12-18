"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ChevronDown, Building2, Check } from "lucide-react";
import type { Organization } from "@/lib/validation/v2";

interface OrgSwitcherProps {
  currentOrg: Organization;
  userOrgs: Organization[];
}

export function OrgSwitcher({ currentOrg, userOrgs }: OrgSwitcherProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const handleOrgChange = (orgSlug: string) => {
    // Extract the path after /dashboard
    const currentPath = pathname.split("/").slice(2).join("/");
    const newPath = `/dashboard/${orgSlug}${currentPath ? `/${currentPath}` : ""}`;
    router.push(newPath);
    setOpen(false);
  };

  if (userOrgs.length <= 1) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm font-medium backdrop-blur-sm">
        <Building2 className="h-4 w-4" />
        <span className="text-card-foreground">{currentOrg.name}</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/80 px-3 py-2 text-sm font-medium backdrop-blur-sm transition-all duration-150 hover:border-accent/30 hover:bg-accent-soft/30"
      >
        <Building2 className="h-4 w-4" />
        <span className="text-card-foreground">{currentOrg.name}</span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-full z-50 mt-2 w-64 rounded-xl border border-border/50 bg-card/95 shadow-xl backdrop-blur-xl">
            <div className="p-2">
              <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Switch Organization
              </div>
              {userOrgs.map((org) => (
                <button
                  key={org.id}
                  onClick={() => handleOrgChange(org.slug)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-all duration-150 hover:bg-accent-soft/30"
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span className="text-card-foreground">{org.name}</span>
                  </div>
                  {org.id === currentOrg.id && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}


