// Architected by Ayman Dakir (aymandakir) – 2025-12

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserCompany } from "@/lib/auth/getCurrentUserCompany";
import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function POST(request: NextRequest) {
  try {
    const userCompany = await getCurrentUserCompany();
    const body = await request.json();
    const { metrics } = body;

    if (userCompany.company.plan !== "pro") {
      return NextResponse.json(
        { error: "Pro plan required" },
        { status: 403 }
      );
    }

    const prompt = `Based on the following CRM metrics, provide a concise 2-3 sentence executive summary:

Total Leads: ${metrics.totalLeads}
Active Deals: ${metrics.activeDeals}
Win Rate: ${metrics.winRate}%
Pipeline Value: €${metrics.pipelineValue.toLocaleString()}
Average Lead Score: ${metrics.averageScore || 50}
High-Scoring Leads (70+): ${metrics.highScoringLeads || 0}

Provide insights and recommendations in a professional, executive-friendly tone.`;

    const { text } = await generateText({
      model: openai("gpt-4o"),
      prompt,
      maxTokens: 150,
    } as Parameters<typeof generateText>[0]);

    return NextResponse.json({ summary: text });
  } catch (error) {
    console.error("AI summary error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to generate summary",
      },
      { status: 500 }
    );
  }
}

