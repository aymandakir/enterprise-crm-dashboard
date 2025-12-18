-- Fix for user signup trigger
-- Run this in Supabase SQL Editor if you're getting "Database error saving new user"

-- Drop and recreate the trigger function with better error handling
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_company_id UUID;
BEGIN
  -- Try to find an existing company (alpha-agency)
  SELECT id INTO default_company_id FROM companies WHERE slug = 'alpha-agency' LIMIT 1;
  
  -- If no default company exists, create one (bypassing RLS with SECURITY DEFINER)
  IF default_company_id IS NULL THEN
    INSERT INTO companies (name, slug, plan)
    VALUES ('Alpha Agency', 'alpha-agency', 'starter')
    RETURNING id INTO default_company_id;
  END IF;
  
  -- Create profile for the new user (bypassing RLS with SECURITY DEFINER)
  INSERT INTO public.profiles (id, company_id, role)
  VALUES (NEW.id, default_company_id, 'admin')
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the user creation
    RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

