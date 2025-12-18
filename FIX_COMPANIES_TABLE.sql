-- Fix companies table: Add organization_id if it doesn't exist
-- Architected by Ayman Dakir (aymandakir) – 2025-12

DO $$
BEGIN
  -- Check if companies table exists
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'companies') THEN
    
    -- If companies has company_id but not organization_id, we need to handle this
    -- But wait - in the new schema, companies is a B2B company record, not the workspace
    -- The workspace is "organizations", and companies belong to organizations
    
    -- So if old companies table exists, it should have been migrated to organizations
    -- The new companies table is for B2B company records (customers)
    
    -- Check if this is the old companies table (workspace) or new companies table (B2B records)
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'slug') THEN
      -- This is the old companies table (workspace) - it should have been migrated
      -- But if it still exists, we need to add organization_id for the new companies table (B2B records)
      -- Actually, the new companies table is separate - it's for B2B company records
      
      -- If companies table doesn't have organization_id, add it
      IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'organization_id') THEN
        -- This means we're creating the NEW companies table (B2B records)
        -- But we need to check if this is the old table or new table
        -- If it has 'slug', it's the old workspace table - skip adding organization_id
        -- If it doesn't have 'slug', it might be a new table - add organization_id
        
        IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'slug') THEN
          -- New companies table (B2B records) - add organization_id
          ALTER TABLE companies ADD COLUMN organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
          RAISE NOTICE 'Added organization_id to companies table';
        END IF;
      END IF;
    END IF;
  END IF;
END $$;


