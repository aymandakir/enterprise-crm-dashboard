// Original implementation: Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { Company, Profile } from "../db/schema";

export interface CurrentUserCompany {
  user: {
    id: string;
    email?: string;
  };
  profile: Profile;
  company: Company;
}

/**
 * Gets the current authenticated user and their company context
 * Throws if user is not authenticated or missing profile/company
 */
export async function getCurrentUserCompany(): Promise<CurrentUserCompany> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Not authenticated");
  }

  // Get profile with company
  let { data: profile } = await supabase
    .from("profiles")
    .select("*, company:companies(*)")
    .eq("id", user.id)
    .single();

  // If profile doesn't exist, create it (fallback if trigger didn't run)
  if (!profile) {
    // Try to find existing company first (alpha-agency should exist from seeding)
    let { data: defaultCompany } = await supabase
      .from("companies")
      .select("*")
      .eq("slug", "alpha-agency")
      .maybeSingle();

    // If company doesn't exist, try to find any company
    if (!defaultCompany) {
      const { data: anyCompany } = await supabase
        .from("companies")
        .select("*")
        .limit(1)
        .maybeSingle();
      defaultCompany = anyCompany;
    }

    // If still no company, we can't create one due to RLS - redirect to error
    if (!defaultCompany) {
      throw new Error("No company found. Please contact an administrator.");
    }

    // Create profile for the user
    const { data: newProfile, error: createProfileError } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        company_id: defaultCompany.id,
        role: "admin",
      })
      .select("*, company:companies(*)")
      .single();

    let finalProfile = profile;
    if (createProfileError) {
      // If it's a unique constraint violation, the profile already exists - fetch it
      if (createProfileError.code === '23505' || createProfileError.message.includes('duplicate') || createProfileError.message.includes('unique')) {
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("*, company:companies(*)")
          .eq("id", user.id)
          .single();
        
        if (existingProfile) {
          finalProfile = existingProfile;
        } else {
          throw new Error("Profile exists but could not be retrieved. Please refresh the page.");
        }
      } else {
        // Other error - log it for debugging
        console.error("Profile creation error:", createProfileError);
        throw new Error(`Failed to create profile: ${createProfileError.message}`);
      }
    } else if (!newProfile) {
      // No error but no data - try to fetch existing profile
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("*, company:companies(*)")
        .eq("id", user.id)
        .single();
      
      if (existingProfile) {
        finalProfile = existingProfile;
      } else {
        throw new Error("Profile creation returned no data. Please try again.");
      }
    } else {
      finalProfile = newProfile;
    }
    
    profile = finalProfile;
  }

  if (!profile) {
    throw new Error("Profile not found");
  }

  const company = profile.company as Company;
  if (!company) {
    throw new Error("Company not found");
  }

  return {
    user: {
      id: user.id,
      email: user.email,
    },
    profile: {
      id: profile.id,
      company_id: profile.company_id,
      role: profile.role,
      created_at: profile.created_at,
    },
    company,
  };
}

