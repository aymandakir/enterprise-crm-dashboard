-- Fix RLS to allow users to create their own profile
-- Run this in Supabase SQL Editor

-- Drop existing insert policy if it exists
DROP POLICY IF EXISTS "Users can insert their profile" ON profiles;

-- Create a more permissive policy that allows users to create their own profile
-- This is needed for the fallback code when trigger doesn't run
CREATE POLICY "Users can insert their profile" ON profiles
  FOR INSERT 
  WITH CHECK (
    id = auth.uid() OR 
    auth.role() = 'service_role' OR
    auth.role() = 'authenticated' -- Allow any authenticated user to create their profile
  );

-- Also ensure users can update their profile (in case of conflicts)
DROP POLICY IF EXISTS "Users can update their profile" ON profiles;
CREATE POLICY "Users can update their profile" ON profiles
  FOR UPDATE 
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());


