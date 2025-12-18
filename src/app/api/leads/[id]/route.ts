import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { updateLead } from "@/lib/db/leads";
import { updateLeadSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userCompany = await getCurrentUserCompany();
    const body = await request.json();

    // Validate with Zod
    const validationResult = updateLeadSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    // Update lead using centralized DB function
    const updatedLead = await updateLead(
      id,
      validationResult.data,
      userCompany.company.id
    );

    return NextResponse.json(updatedLead);
  } catch (error) {
    console.error("Update lead error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}

