-- Migration Script: Old Schema → New Schema
-- Architected by Ayman Dakir (aymandakir) – 2025-12
-- Run this BEFORE running supabase-schema-v2.sql if you have existing data

-- Step 1: Check if old tables exist and migrate data
DO $$
BEGIN
  -- Check if old companies table exists
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'companies' AND NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations')) THEN
    
    -- Create organizations table from companies
    CREATE TABLE IF NOT EXISTS organizations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro', 'enterprise')),
      stripe_customer_id TEXT,
      stripe_subscription_id TEXT,
      subscription_status TEXT DEFAULT 'active' CHECK (subscription_status IN ('active', 'trialing', 'past_due', 'canceled', 'incomplete')),
      trial_ends_at TIMESTAMPTZ,
      seats INTEGER DEFAULT 1 CHECK (seats > 0),
      max_seats INTEGER DEFAULT 1 CHECK (max_seats > 0),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    -- Migrate companies to organizations
    INSERT INTO organizations (id, name, slug, plan, subscription_status, seats, max_seats, created_at, updated_at)
    SELECT 
      id,
      name,
      COALESCE(slug, 'org-' || substring(id::text, 1, 8)),
      COALESCE(plan, 'starter'),
      'active',
      1,
      CASE WHEN plan = 'pro' THEN 20 ELSE 5 END,
      created_at,
      COALESCE(updated_at, created_at)
    FROM companies
    ON CONFLICT (id) DO NOTHING;

    -- Create organization_members from profiles
    CREATE TABLE IF NOT EXISTS organization_members (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
      invited_by UUID REFERENCES auth.users(id),
      joined_at TIMESTAMPTZ DEFAULT NOW(),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(organization_id, user_id)
    );

    INSERT INTO organization_members (organization_id, user_id, role, joined_at, created_at)
    SELECT 
      company_id,
      id,
      COALESCE(role, 'member'),
      created_at,
      created_at
    FROM profiles
    WHERE company_id IN (SELECT id FROM organizations)
    ON CONFLICT (organization_id, user_id) DO NOTHING;

    -- Handle pipeline_stages migration
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'pipeline_stages') THEN
      -- Rename company_id to organization_id if it exists
      IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pipeline_stages' AND column_name = 'company_id') THEN
        ALTER TABLE pipeline_stages RENAME COLUMN company_id TO organization_id;
      END IF;
      
      -- Add missing columns if they don't exist
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pipeline_stages' AND column_name = 'is_closed') THEN
        ALTER TABLE pipeline_stages ADD COLUMN is_closed BOOLEAN DEFAULT FALSE;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pipeline_stages' AND column_name = 'is_won') THEN
        ALTER TABLE pipeline_stages ADD COLUMN is_won BOOLEAN DEFAULT FALSE;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pipeline_stages' AND column_name = 'probability') THEN
        ALTER TABLE pipeline_stages ADD COLUMN probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100);
      END IF;
      
      -- Update foreign key constraint if needed
      IF EXISTS (
        SELECT FROM information_schema.table_constraints 
        WHERE table_schema = 'public' 
        AND table_name = 'pipeline_stages' 
        AND constraint_name LIKE '%company_id%'
      ) THEN
        -- Drop old foreign key
        ALTER TABLE pipeline_stages DROP CONSTRAINT IF EXISTS pipeline_stages_company_id_fkey;
        -- Add new foreign key
        ALTER TABLE pipeline_stages 
        ADD CONSTRAINT pipeline_stages_organization_id_fkey 
        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
      END IF;
    END IF;

    -- Rename leads.company_id to organization_id if it exists
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'company_id') THEN
      -- First, rename the table to deals if it doesn't exist
      IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'deals') THEN
        ALTER TABLE leads RENAME TO deals;
      END IF;
      
      -- Rename company_id to organization_id in deals
      IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'company_id') THEN
        ALTER TABLE deals RENAME COLUMN company_id TO organization_id;
      END IF;
      
      -- Rename value_eur to value if needed
      IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'value_eur') THEN
        ALTER TABLE deals RENAME COLUMN value_eur TO value;
      END IF;
      
      -- Add missing columns to deals if they don't exist
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'currency') THEN
        ALTER TABLE deals ADD COLUMN currency TEXT DEFAULT 'EUR';
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'probability') THEN
        ALTER TABLE deals ADD COLUMN probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100);
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'contact_id') THEN
        ALTER TABLE deals ADD COLUMN contact_id UUID;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'company_id') THEN
        ALTER TABLE deals ADD COLUMN company_id UUID REFERENCES companies(id) ON DELETE SET NULL;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'owner_id') THEN
        ALTER TABLE deals ADD COLUMN owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'expected_close_date') THEN
        ALTER TABLE deals ADD COLUMN expected_close_date DATE;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'score_updated_at') THEN
        ALTER TABLE deals ADD COLUMN score_updated_at TIMESTAMPTZ;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'last_activity_at') THEN
        ALTER TABLE deals ADD COLUMN last_activity_at TIMESTAMPTZ;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'closed_at') THEN
        ALTER TABLE deals ADD COLUMN closed_at TIMESTAMPTZ;
      END IF;
      
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'closed_won') THEN
        ALTER TABLE deals ADD COLUMN closed_won BOOLEAN DEFAULT FALSE;
      END IF;
    END IF;

  END IF;
END $$;

-- Step 2: Now you can run supabase-schema-v2.sql safely
-- The schema script will use CREATE TABLE IF NOT EXISTS, so it won't recreate existing tables

