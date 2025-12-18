import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { scoreLead } from "@/lib/ai/scoreLead";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const userCompany = await getCurrentUserCompany();
    
    // Rate limiting
    const rateLimitKey = `score:${userCompany.company.id}`;
    const rateLimit = await checkRateLimit(rateLimitKey, {
      maxRequests: 60,
      windowMs: 60 * 60 * 1000, // 1 hour
    });

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Rate limit exceeded",
          message: `You've exceeded the limit of 60 scoring requests per hour. Please try again after ${rateLimit.resetAt.toLocaleTimeString()}.`,
        },
        { status: 429 }
      );
    }

    const supabase = await createServerSupabaseClient();

    const body = await request.json();
    const { leadId, name, company_name, source, notes, email } = body;

    if (!leadId) {
      return NextResponse.json(
        { error: "leadId is required" },
        { status: 400 }
      );
    }

    // Verify lead belongs to user's company
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("*")
      .eq("id", leadId)
      .eq("company_id", userCompany.company.id)
      .single();

    if (leadError || !lead) {
      return NextResponse.json(
        { error: "Lead not found" },
        { status: 404 }
      );
    }

    // Score the lead
    const scoring = await scoreLead({
      name: name || lead.name,
      company_name: company_name || lead.company_name,
      source: source || lead.source,
      notes: notes || lead.notes,
      email: email || lead.email,
    });

    // Update lead with score
    const { data: updatedLead, error: updateError } = await supabase
      .from("leads")
      .update({
        score: scoring.score,
        score_rationale: scoring.rationale,
        updated_at: new Date().toISOString(),
      })
      .eq("id", leadId)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update lead" },
        { status: 500 }
      );
    }

    return NextResponse.json(updatedLead);
  } catch (error) {
    console.error("Score lead error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

