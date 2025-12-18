// Architected by Ayman Dakir (aymandakir) – 2025-12

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateDeal } from "@/lib/db/deals";
import { updateDealSchema } from "@/lib/validation/v2";
import { logger } from "@/lib/logger";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn("Deal update attempted without authentication", {
        action: "update_deal",
        dealId: id,
      });
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { organization_id, ...updates } = body;

    if (!organization_id) {
      return NextResponse.json(
        { error: "organization_id is required" },
        { status: 400 }
      );
    }

    // Validate with Zod
    const validationResult = updateDealSchema.safeParse(updates);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    // Update deal
    const updatedDeal = await updateDeal(
      id,
      validationResult.data,
      organization_id,
      user.id
    );

    logger.info("Deal updated successfully", {
      userId: user.id,
      organizationId: organization_id,
      dealId: id,
      action: "update_deal",
    });

    return NextResponse.json(updatedDeal);
  } catch (error) {
    logger.error("Update deal error", error, {
      action: "update_deal",
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}

