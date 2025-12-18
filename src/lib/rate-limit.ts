// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "./supabase/server";

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  maxRequests: 60,
  windowMs: 60 * 60 * 1000, // 1 hour
};

/**
 * Simple rate limiter using Supabase
 * Tracks request counts per company/user in a rate_limits table
 */
export async function checkRateLimit(
  key: string,
  config: RateLimitConfig = DEFAULT_CONFIG
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const supabase = await createServerSupabaseClient();
  const now = new Date();
  const windowStart = new Date(now.getTime() - config.windowMs);

  // Try to get or create rate limit record
  const { data: existing } = await supabase
    .from("rate_limits")
    .select("*")
    .eq("key", key)
    .single();

  if (!existing) {
    // Create new record
    const resetAt = new Date(now.getTime() + config.windowMs);
    await supabase.from("rate_limits").insert({
      key,
      count: 1,
      reset_at: resetAt.toISOString(),
    });

    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetAt,
    };
  }

  // Check if window has expired
  const resetAt = new Date(existing.reset_at);
  if (resetAt < now) {
    // Reset the counter
    const newResetAt = new Date(now.getTime() + config.windowMs);
    await supabase
      .from("rate_limits")
      .update({
        count: 1,
        reset_at: newResetAt.toISOString(),
      })
      .eq("key", key);

    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetAt: newResetAt,
    };
  }

  // Check if limit exceeded
  if (existing.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt,
    };
  }

  // Increment counter
  await supabase
    .from("rate_limits")
    .update({
      count: existing.count + 1,
    })
    .eq("key", key);

  return {
    allowed: true,
    remaining: config.maxRequests - (existing.count + 1),
    resetAt,
  };
}


