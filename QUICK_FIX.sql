-- Quick Fix: Create organizations table and rename company_id to organization_id
-- Run this if you're getting "column organization_id does not exist" errors
-- Architected by Ayman Dakir (aymandakir) – 2025-12

-- Step 1: Create organizations table from companies if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
    -- Create organizations table
    CREATE TABLE organizations (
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
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'companies') THEN
      -- Check if companies has updated_at column
      IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'updated_at') THEN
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
          updated_at
        FROM companies
        ON CONFLICT (id) DO NOTHING;
      ELSE
        -- Companies table doesn't have updated_at, use created_at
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
          created_at
        FROM companies
        ON CONFLICT (id) DO NOTHING;
      END IF;
      
      RAISE NOTICE 'Created organizations table and migrated data from companies';
    ELSE
      RAISE NOTICE 'Created organizations table (no companies to migrate)';
    END IF;
  END IF;
END $$;

-- Step 2: Fix pipeline_stages
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pipeline_stages' AND column_name = 'company_id') THEN
    -- Drop old foreign key constraint
    ALTER TABLE pipeline_stages DROP CONSTRAINT IF EXISTS pipeline_stages_company_id_fkey;
    
    -- Rename column
    ALTER TABLE pipeline_stages RENAME COLUMN company_id TO organization_id;
    
    -- Add new foreign key constraint
    ALTER TABLE pipeline_stages 
    ADD CONSTRAINT pipeline_stages_organization_id_fkey 
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
    
    RAISE NOTICE 'Renamed pipeline_stages.company_id to organization_id';
  END IF;
END $$;

-- Step 3: Fix leads/deals table
DO $$
BEGIN
  -- Check if leads table exists with company_id
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'company_id') THEN
    -- Rename table if deals doesn't exist
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'deals') THEN
      ALTER TABLE leads RENAME TO deals;
      RAISE NOTICE 'Renamed leads table to deals';
    END IF;
  END IF;
  
  -- Fix deals table
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'company_id') THEN
    -- Drop old foreign key constraints
    ALTER TABLE deals DROP CONSTRAINT IF EXISTS deals_company_id_fkey;
    ALTER TABLE deals DROP CONSTRAINT IF EXISTS leads_company_id_fkey;
    
    -- Rename column
    ALTER TABLE deals RENAME COLUMN company_id TO organization_id;
    
    -- Add new foreign key constraint
    ALTER TABLE deals 
    ADD CONSTRAINT deals_organization_id_fkey 
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
    
    RAISE NOTICE 'Renamed deals.company_id to organization_id';
  END IF;
END $$;

-- Verify changes
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name IN ('pipeline_stages', 'deals', 'leads')
  AND column_name IN ('company_id', 'organization_id')
ORDER BY table_name, column_name;

