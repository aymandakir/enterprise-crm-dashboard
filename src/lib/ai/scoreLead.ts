// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";

export interface ScoreLeadInput {
  name: string;
  company_name: string;
  source: string;
  notes?: string | null;
  email?: string;
}

export interface ScoreLeadOutput {
  score: number;
  rationale: string;
}

/**
 * Scores a lead using GPT-4o via Vercel AI SDK
 * Returns a score 0-100 and rationale
 */
export async function scoreLead(
  input: ScoreLeadInput
): Promise<ScoreLeadOutput> {
  try {
    const prompt = `You are a CRM lead scoring expert. Analyze the following lead information and provide a score from 0-100 and a brief rationale (1-2 sentences).

Lead Information:
- Name: ${input.name}
- Company: ${input.company_name}
- Source: ${input.source}
- Email: ${input.email || "Not provided"}
- Notes: ${input.notes || "None"}

Consider factors like:
- Company size and industry (if inferable)
- Lead source quality
- Contact information completeness
- Any signals in notes

Respond in JSON format:
{
  "score": <number 0-100>,
  "rationale": "<1-2 sentence explanation>"
}`;

    const result = await generateText({
      model: openai("gpt-4o"),
      prompt,
      temperature: 0.7,
    });

    // Parse JSON response
    const text = result.text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        score: Math.max(0, Math.min(100, parseInt(parsed.score) || 50)),
        rationale: parsed.rationale || "AI analysis completed",
      };
    }

    // Fallback if JSON parsing fails
    const scoreMatch = text.match(/\b(\d{1,3})\b/);
    const score = scoreMatch
      ? Math.max(0, Math.min(100, parseInt(scoreMatch[1])))
      : 50;

    return {
      score,
      rationale: text.substring(0, 200) || "AI analysis completed",
    };
  } catch (error) {
    console.error("AI scoring error:", error);
    // Fallback to mid-range score
    return {
      score: 50,
      rationale: "Scoring unavailable - using default score",
    };
  }
}

