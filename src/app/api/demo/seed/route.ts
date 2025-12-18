// Architected by Ayman Dakir (aymandakir) – 2025-12
// Demo Mode: API endpoint to seed demo organization

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { seedDemoOrganization } from "@/lib/db/seed-demo";
import { logger } from "@/lib/logger";

export async function POST(_request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      logger.warn("Demo seed attempted without authentication", {
        action: "demo_seed",
      });
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    logger.info("Starting demo organization seed", {
      userId: user.id,
      action: "demo_seed",
    });

    const orgId = await seedDemoOrganization(user.id);

    logger.info("Demo organization seed completed", {
      userId: user.id,
      organizationId: orgId,
      action: "demo_seed",
    });

    return NextResponse.json({
      success: true,
      organizationId: orgId,
      slug: "demo-company",
      message: "Demo organization created successfully",
    });
  } catch (error) {
    logger.error("Failed to seed demo organization", error, {
      action: "demo_seed",
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to seed demo data",
      },
      { status: 500 }
    );
  }
}


