-- Fix RLS policies to allow service role (admin) to bypass RLS for seeding
-- Run this in Supabase SQL Editor

-- Allow service role to bypass RLS for companies table
CREATE POLICY "Service role can manage companies" ON companies
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Allow service role to bypass RLS for profiles table  
CREATE POLICY "Service role can manage profiles" ON profiles
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Allow service role to bypass RLS for pipeline_stages table
CREATE POLICY "Service role can manage pipeline_stages" ON pipeline_stages
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Allow service role to bypass RLS for leads table
CREATE POLICY "Service role can manage leads" ON leads
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');


