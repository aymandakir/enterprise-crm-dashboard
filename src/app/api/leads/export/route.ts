import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(_request: NextRequest) {
  try {
    const userCompany = await getCurrentUserCompany();

    // Check if user has Pro plan
    if (userCompany.company.plan !== "pro") {
      return NextResponse.json(
        { error: "Pro plan required" },
        { status: 403 }
      );
    }

    const supabase = await createServerSupabaseClient();

    // Fetch leads
    const { data: leads, error } = await supabase
      .from("leads")
      .select("*")
      .eq("company_id", userCompany.company.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Failed to fetch leads" },
        { status: 500 }
      );
    }

    // Generate CSV
    const headers = [
      "Name",
      "Email",
      "Company",
      "Value (€)",
      "Source",
      "Score",
      "Stage",
      "Created",
      "Last Contacted",
    ];

    const rows = (leads || []).map((lead) => [
      lead.name,
      lead.email,
      lead.company_name,
      lead.value_eur?.toString() || "0",
      lead.source || "",
      lead.score?.toString() || "0",
      "", // Stage name would need a join
      new Date(lead.created_at).toISOString(),
      lead.last_contacted_at
        ? new Date(lead.last_contacted_at).toISOString()
        : "",
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

