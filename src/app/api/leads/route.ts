import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { createLead } from "@/lib/db/leads";
import { scoreLead } from "@/lib/ai/scoreLead";
import { createLeadSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const userCompany = await getCurrentUserCompany();
    const body = await request.json();

    // Validate with Zod
    const validationResult = createLeadSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    // Score the lead
    const scoring = await scoreLead({
      name: data.name,
      company_name: data.company_name,
      source: data.source || "",
      notes: data.notes || null,
      email: data.email,
    });

    // Create lead using centralized DB function
    const lead = await createLead(
      {
        ...data,
        score: scoring.score,
        score_rationale: scoring.rationale,
      },
      userCompany.company.id
    );

    return NextResponse.json(lead);
  } catch (error) {
    console.error("Create lead error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}

