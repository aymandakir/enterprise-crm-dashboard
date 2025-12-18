// Architected by Ayman Dakir (aymandakir) – 2025-12

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createDeal } from "@/lib/db/deals";
import { scoreDeal } from "@/lib/ai/scoreDeal";
import { createDealSchema } from "@/lib/validation/v2";
import { checkPlanLimit } from "@/lib/billing/plans";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn("Deal creation attempted without authentication", {
        action: "create_deal",
      });
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { organization_id, ...dealData } = body;

    if (!organization_id) {
      return NextResponse.json(
        { error: "organization_id is required" },
        { status: 400 }
      );
    }

    // Check plan limits
    const limitCheck = await checkPlanLimit(organization_id, "deals");
    if (!limitCheck.allowed) {
      logger.warn("Deal creation blocked by plan limit", {
        userId: user.id,
        organizationId: organization_id,
        action: "create_deal",
        reason: limitCheck.reason,
      });
      return NextResponse.json(
        { error: limitCheck.reason },
        { status: 403 }
      );
    }

    // Validate with Zod
    const validationResult = createDealSchema.safeParse(dealData);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    // Create deal
    const deal = await createDeal(
      validationResult.data,
      organization_id,
      user.id
    );

    logger.info("Deal created successfully", {
      userId: user.id,
      organizationId: organization_id,
      dealId: deal.id,
      action: "create_deal",
    });

    // Score the deal asynchronously
    scoreDeal(deal.id).catch((error) => {
      logger.error("Failed to score deal", error, {
        userId: user.id,
        organizationId: organization_id,
        dealId: deal.id,
        action: "score_deal",
      });
    });

    return NextResponse.json(deal);
  } catch (error) {
    logger.error("Create deal error", error, {
      action: "create_deal",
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

