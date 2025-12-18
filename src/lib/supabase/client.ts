// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { createBrowserClient } from "@supabase/ssr";

/**
 * Client-side Supabase client for use in Client Components
 */
export function createClientSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file."
    );
  }
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

