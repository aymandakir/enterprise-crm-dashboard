-- Fix RLS to allow users to see companies for profile creation fallback
-- Run this in Supabase SQL Editor

-- Allow authenticated users to view companies (needed for fallback profile creation)
DROP POLICY IF EXISTS "Authenticated users can view companies" ON companies;
CREATE POLICY "Authenticated users can view companies" ON companies
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- This allows the fallback code to find companies when creating profiles


