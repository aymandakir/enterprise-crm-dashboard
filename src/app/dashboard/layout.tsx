// Architected by Ayman Dakir (aymandakir) – 2025-12
// Dashboard Layout - Public access allowed for /dashboard
// Auth is handled by middleware and org-scoped layouts

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Simply pass through children - auth is handled by:
  // 1. Middleware for route-level protection
  // 2. [orgSlug]/layout.tsx for org-scoped routes
  // 3. page.tsx for public dashboard at /dashboard
  return <>{children}</>;
}
