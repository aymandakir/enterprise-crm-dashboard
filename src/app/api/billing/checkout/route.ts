// Architected by Ayman Dakir (aymandakir) – 2025-12

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createCheckoutSession } from "@/lib/billing/stripe";
import { requireRole } from "@/lib/auth/getCurrentOrg";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      logger.warn("Checkout attempted without authentication", {
        action: "create_checkout",
      });
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { organization_id, plan, seats } = await request.json();

    if (!organization_id || !plan) {
      return NextResponse.json(
        { error: "organization_id and plan are required" },
        { status: 400 }
      );
    }

    // Verify user is admin/owner
    try {
      await requireRole(organization_id, user.id, ["owner", "admin"]);
    } catch {
      return NextResponse.json(
        { error: "Access denied: Admin or owner role required" },
        { status: 403 }
      );
    }

    // Create checkout session
    const url = await createCheckoutSession(
      organization_id,
      plan,
      seats || 1
    );

    logger.info("Stripe checkout session created", {
      userId: user.id,
      organizationId: organization_id,
      plan: plan,
      action: "create_checkout",
    });

    return NextResponse.json({ url });
  } catch (error) {
    logger.error("Failed to create checkout session", error, {
      action: "create_checkout",
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create checkout session",
      },
      { status: 500 }
    );
  }
}
