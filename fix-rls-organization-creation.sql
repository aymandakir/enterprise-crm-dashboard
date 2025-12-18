-- Fix RLS policies to allow organization creation
-- Architected by Ayman Dakir (aymandakir) – 2025-12
-- This fixes the infinite recursion issue when creating organizations

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Admins can manage members" ON organization_members;
DROP POLICY IF EXISTS "Users can view org members" ON organization_members;

-- Allow users to insert themselves as members (for organization creation)
CREATE POLICY "Users can insert themselves as members" ON organization_members
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
  );

-- Allow users to view members of organizations they belong to
CREATE POLICY "Users can view org members" ON organization_members
  FOR SELECT USING (
    organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

-- Allow admins/owners to manage members (but not themselves - to avoid recursion)
CREATE POLICY "Admins can manage members" ON organization_members
  FOR ALL USING (
    organization_id IN (
      SELECT organization_id FROM organization_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
    AND user_id != auth.uid() -- Prevent self-modification recursion
  );

-- Allow users to update their own role (for initial setup)
CREATE POLICY "Users can update their own membership" ON organization_members
  FOR UPDATE USING (
    user_id = auth.uid()
  );


