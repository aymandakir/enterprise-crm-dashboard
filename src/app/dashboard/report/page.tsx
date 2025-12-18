// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function ReportPage() {
  let userCompany;
  try {
    userCompany = await getCurrentUserCompany();
  } catch {
    redirect("/login");
  }

  const supabase = await createServerSupabaseClient();

  // Fetch leads
  const { data: leads } = await supabase
    .from("leads")
    .select("*")
    .eq("company_id", userCompany.company.id)
    .order("value_eur", { ascending: false })
    .limit(10);

  // Calculate metrics
  const totalLeads = leads?.length || 0;
  const totalValue = leads?.reduce((sum, l) => sum + (l.value_eur || 0), 0) || 0;
  const avgScore =
    leads && leads.length > 0
      ? Math.round(
          leads.reduce((sum, l) => sum + (l.score || 0), 0) / leads.length
        )
      : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-8 print:p-4">
      <div className="mb-8 border-b border-border/50 pb-4">
        <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">
          CRM Dashboard Report
        </h1>
        <p className="mt-2 text-muted-foreground leading-relaxed">
          {userCompany.company.name} • Generated{" "}
          {new Date().toLocaleDateString()}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-border/50 bg-card/80 p-4 shadow-sm backdrop-blur-sm">
          <p className="text-sm text-muted-foreground">Total Leads</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-card-foreground">
            {totalLeads}
          </p>
        </div>
        <div className="rounded-xl border border-border/50 bg-card/80 p-4 shadow-sm backdrop-blur-sm">
          <p className="text-sm text-muted-foreground">Pipeline Value</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-card-foreground">
            €{totalValue.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-border/50 bg-card/80 p-4 shadow-sm backdrop-blur-sm">
          <p className="text-sm text-muted-foreground">Avg Lead Score</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-card-foreground">{avgScore}</p>
        </div>
      </div>

      <div className="rounded-xl border border-border/50 bg-card/80 p-6 shadow-sm backdrop-blur-sm">
        <h2 className="mb-4 text-xl font-semibold tracking-tight text-card-foreground">
          Top 10 Leads
        </h2>
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/50">
              <th className="px-4 py-2 text-left text-sm font-medium tracking-tight text-muted-foreground">
                Name
              </th>
              <th className="px-4 py-2 text-left text-sm font-medium tracking-tight text-muted-foreground">
                Company
              </th>
              <th className="px-4 py-2 text-left text-sm font-medium tracking-tight text-muted-foreground">
                Value
              </th>
              <th className="px-4 py-2 text-left text-sm font-medium tracking-tight text-muted-foreground">
                Score
              </th>
            </tr>
          </thead>
          <tbody>
            {leads?.map((lead) => (
              <tr key={lead.id} className="border-b border-border/30 transition-colors hover:bg-accent-soft/20">
                <td className="px-4 py-2 text-sm text-card-foreground">
                  {lead.name}
                </td>
                <td className="px-4 py-2 text-sm text-muted-foreground">
                  {lead.company_name}
                </td>
                <td className="px-4 py-2 text-sm font-medium text-card-foreground">
                  €{lead.value_eur?.toLocaleString() || "0"}
                </td>
                <td className="px-4 py-2 text-sm text-muted-foreground">
                  {lead.score}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 border-t border-border/50 pt-4 text-center text-xs text-muted-foreground leading-relaxed">
        <p>
          Use browser Print → Save as PDF to generate a PDF version of this
          report.
        </p>
        <p className="mt-2">
          Enterprise CRM Dashboard • Built by Ayman Dakir (@aymandakir)
        </p>
      </div>
    </div>
  );
}

