-- Enterprise CRM SaaS - Enhanced Production Schema
-- Architected by Ayman Dakir (aymandakir) – 2025-12
-- Run this in Supabase SQL Editor after backing up existing data

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy search

-- ============================================================================
-- ORGANIZATIONS (Workspaces)
-- ============================================================================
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

CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_stripe_customer ON organizations(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;

-- ============================================================================
-- ORGANIZATION MEMBERS (Multi-User Support)
-- ============================================================================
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

CREATE INDEX idx_org_members_user ON organization_members(user_id);
CREATE INDEX idx_org_members_org ON organization_members(organization_id);

-- ============================================================================
-- COMPANIES (B2B Company Records)
-- ============================================================================
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  website TEXT,
  industry TEXT,
  size TEXT CHECK (size IN ('small', 'medium', 'large', 'enterprise')),
  annual_revenue NUMERIC,
  address TEXT,
  city TEXT,
  country TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes only if columns exist
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'organization_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_companies_org ON companies(organization_id);
  END IF;
  
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'name'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_companies_name ON companies USING gin(name gin_trgm_ops);
  END IF;
END $$;

-- ============================================================================
-- CONTACTS (People)
-- ============================================================================
CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  job_title TEXT,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes only if table and columns exist
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'contacts'
  ) THEN
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'contacts' AND column_name = 'organization_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_contacts_org ON contacts(organization_id);
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'contacts' AND column_name = 'company_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(company_id) WHERE company_id IS NOT NULL;
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'contacts' AND column_name = 'owner_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_contacts_owner ON contacts(owner_id) WHERE owner_id IS NOT NULL;
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'contacts' AND column_name = 'email'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email) WHERE email IS NOT NULL;
    END IF;
  END IF;
END $$;

-- ============================================================================
-- PIPELINE STAGES (Enhanced)
-- ============================================================================
CREATE TABLE IF NOT EXISTS pipeline_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  is_closed BOOLEAN DEFAULT FALSE,
  is_won BOOLEAN DEFAULT FALSE,
  probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, position)
);

-- Create index only if column exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_stages' AND column_name = 'organization_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_pipeline_stages_org ON pipeline_stages(organization_id);
  END IF;
END $$;

-- ============================================================================
-- DEALS (Enhanced Leads)
-- ============================================================================
CREATE TABLE IF NOT EXISTS deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  stage_id UUID REFERENCES pipeline_stages(id) ON DELETE SET NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  value NUMERIC DEFAULT 0 CHECK (value >= 0),
  currency TEXT DEFAULT 'EUR',
  probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  expected_close_date DATE,
  source TEXT,
  score INTEGER DEFAULT 50 CHECK (score >= 0 AND score <= 100),
  score_rationale TEXT,
  score_updated_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  closed_won BOOLEAN DEFAULT FALSE
);

-- Create indexes only if table and columns exist
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'deals'
  ) THEN
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'organization_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_deals_org ON deals(organization_id);
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'stage_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(stage_id) WHERE stage_id IS NOT NULL;
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'owner_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_deals_owner ON deals(owner_id) WHERE owner_id IS NOT NULL;
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'contact_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_deals_contact ON deals(contact_id) WHERE contact_id IS NOT NULL;
    END IF;
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'company_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_deals_company ON deals(company_id) WHERE company_id IS NOT NULL;
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'closed_won'
    ) AND EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'closed_at'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_deals_closed ON deals(closed_won, closed_at) WHERE closed_at IS NOT NULL;
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'score'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_deals_score ON deals(score) WHERE score IS NOT NULL;
    END IF;
  END IF;
END $$;

-- ============================================================================
-- ACTIVITIES (Activity Log)
-- ============================================================================
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('call', 'email', 'meeting', 'note', 'task', 'stage_change', 'score_update', 'created', 'updated')),
  title TEXT NOT NULL,
  description TEXT,
  metadata JSONB DEFAULT '{}',
  occurred_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activities_org ON activities(organization_id);
CREATE INDEX idx_activities_deal ON activities(deal_id) WHERE deal_id IS NOT NULL;
CREATE INDEX idx_activities_contact ON activities(contact_id) WHERE contact_id IS NOT NULL;
CREATE INDEX idx_activities_user ON activities(user_id);
CREATE INDEX idx_activities_type ON activities(type);
CREATE INDEX idx_activities_occurred ON activities(occurred_at DESC);

-- ============================================================================
-- DEAL SCORING HISTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS deal_scoring_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  rationale TEXT,
  factors JSONB DEFAULT '{}',
  model_version TEXT DEFAULT 'v1',
  calculated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes only if table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'deal_scoring_history'
  ) THEN
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deal_scoring_history' AND column_name = 'deal_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_scoring_history_deal ON deal_scoring_history(deal_id);
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'deal_scoring_history' AND column_name = 'calculated_at'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_scoring_history_calculated ON deal_scoring_history(calculated_at DESC);
    END IF;
  END IF;
END $$;

-- ============================================================================
-- ANALYTICS EVENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  deal_id UUID REFERENCES deals(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}',
  occurred_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes only if table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'analytics_events'
  ) THEN
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'analytics_events' AND column_name = 'organization_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_analytics_events_org ON analytics_events(organization_id);
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'analytics_events' AND column_name = 'event_type'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'analytics_events' AND column_name = 'occurred_at'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_analytics_events_occurred ON analytics_events(occurred_at DESC);
    END IF;
  END IF;
END $$;

-- ============================================================================
-- STRIPE SUBSCRIPTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  stripe_customer_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'trialing', 'past_due', 'canceled', 'incomplete', 'incomplete_expired')),
  plan TEXT NOT NULL,
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes only if table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'subscriptions'
  ) THEN
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'organization_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_subscriptions_org ON subscriptions(organization_id);
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'stripe_subscription_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_sub ON subscriptions(stripe_subscription_id);
    END IF;
  END IF;
END $$;

-- ============================================================================
-- SUBSCRIPTION USAGE (for plan limits)
-- ============================================================================
CREATE TABLE IF NOT EXISTS subscription_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  seats_used INTEGER DEFAULT 0 CHECK (seats_used >= 0),
  deals_count INTEGER DEFAULT 0 CHECK (deals_count >= 0),
  contacts_count INTEGER DEFAULT 0 CHECK (contacts_count >= 0),
  ai_scoring_calls INTEGER DEFAULT 0 CHECK (ai_scoring_calls >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, period_start, period_end)
);

-- Create indexes only if table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'subscription_usage'
  ) THEN
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'subscription_usage' AND column_name = 'organization_id'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_usage_org ON subscription_usage(organization_id);
    END IF;
    
    IF EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'subscription_usage' AND column_name = 'period_start'
    ) AND EXISTS (
      SELECT FROM information_schema.columns 
      WHERE table_schema = 'public' AND table_name = 'subscription_usage' AND column_name = 'period_end'
    ) THEN
      CREATE INDEX IF NOT EXISTS idx_usage_period ON subscription_usage(period_start, period_end);
    END IF;
  END IF;
END $$;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

-- Organizations
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view their organizations" ON organizations;
CREATE POLICY "Members can view their organizations" ON organizations
  FOR SELECT USING (
    id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can update their organization" ON organizations;
CREATE POLICY "Admins can update their organization" ON organizations
  FOR UPDATE USING (
    id IN (
      SELECT organization_id FROM organization_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Organization Members
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view org members" ON organization_members;
CREATE POLICY "Users can view org members" ON organization_members
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can manage members" ON organization_members;
CREATE POLICY "Admins can manage members" ON organization_members
  FOR ALL USING (
    organization_id IN (
      SELECT organization_id FROM organization_members 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Companies (B2B Company Records - only if table exists with organization_id)
DO $$
BEGIN
  -- Only create policies if companies table exists and has organization_id column
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'companies'
  ) AND EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'companies' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Members can view companies" ON companies;
    EXECUTE 'CREATE POLICY "Members can view companies" ON companies
      FOR SELECT USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';

    DROP POLICY IF EXISTS "Members can manage companies" ON companies;
    EXECUTE 'CREATE POLICY "Members can manage companies" ON companies
      FOR ALL USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';
  END IF;
END $$;

-- Contacts (only if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'contacts'
  ) THEN
    ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Members can view contacts" ON contacts;
    EXECUTE 'CREATE POLICY "Members can view contacts" ON contacts
      FOR SELECT USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';

    DROP POLICY IF EXISTS "Members can manage contacts" ON contacts;
    EXECUTE 'CREATE POLICY "Members can manage contacts" ON contacts
      FOR ALL USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';
  END IF;
END $$;

-- Pipeline Stages (only if organization_id column exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'pipeline_stages' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE pipeline_stages ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Members can view stages" ON pipeline_stages;
    EXECUTE 'CREATE POLICY "Members can view stages" ON pipeline_stages
      FOR SELECT USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';

    DROP POLICY IF EXISTS "Admins can manage stages" ON pipeline_stages;
    EXECUTE 'CREATE POLICY "Admins can manage stages" ON pipeline_stages
      FOR ALL USING (
        organization_id IN (
          SELECT organization_id FROM organization_members 
          WHERE user_id = auth.uid() AND role IN (''owner'', ''admin'')
        )
      )';
  END IF;
END $$;

-- Deals (only if organization_id column exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE deals ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Members can view deals" ON deals;
    EXECUTE 'CREATE POLICY "Members can view deals" ON deals
      FOR SELECT USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';

    DROP POLICY IF EXISTS "Members can manage deals" ON deals;
    EXECUTE 'CREATE POLICY "Members can manage deals" ON deals
      FOR ALL USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';
  END IF;
END $$;

-- Activities (only if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'activities'
  ) THEN
    ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Members can view activities" ON activities;
    EXECUTE 'CREATE POLICY "Members can view activities" ON activities
      FOR SELECT USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';

    DROP POLICY IF EXISTS "Members can create activities" ON activities;
    EXECUTE 'CREATE POLICY "Members can create activities" ON activities
      FOR INSERT WITH CHECK (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
        AND user_id = auth.uid()
      )';
  END IF;
END $$;

-- Deal Scoring History (only if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'deal_scoring_history'
  ) THEN
    ALTER TABLE deal_scoring_history ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Members can view scoring history" ON deal_scoring_history;
    EXECUTE 'CREATE POLICY "Members can view scoring history" ON deal_scoring_history
      FOR SELECT USING (
        deal_id IN (
          SELECT id FROM deals WHERE organization_id IN (
            SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
          )
        )
      )';
  END IF;
END $$;

-- Analytics Events (only if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'analytics_events'
  ) THEN
    ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Members can view analytics" ON analytics_events;
    EXECUTE 'CREATE POLICY "Members can view analytics" ON analytics_events
      FOR SELECT USING (
        organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
      )';
  END IF;
END $$;

-- Subscriptions (only if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'subscriptions'
  ) THEN
    ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Admins can view subscriptions" ON subscriptions;
    EXECUTE 'CREATE POLICY "Admins can view subscriptions" ON subscriptions
      FOR SELECT USING (
        organization_id IN (
          SELECT organization_id FROM organization_members 
          WHERE user_id = auth.uid() AND role IN (''owner'', ''admin'')
        )
      )';
  END IF;
END $$;

-- Subscription Usage (only if table exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'subscription_usage'
  ) THEN
    ALTER TABLE subscription_usage ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Admins can view usage" ON subscription_usage;
    EXECUTE 'CREATE POLICY "Admins can view usage" ON subscription_usage
      FOR SELECT USING (
        organization_id IN (
          SELECT organization_id FROM organization_members 
          WHERE user_id = auth.uid() AND role IN (''owner'', ''admin'')
        )
      )';
  END IF;
END $$;

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers (only if tables exist)
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
    DROP TRIGGER IF EXISTS update_organizations_updated_at ON organizations;
    CREATE TRIGGER update_organizations_updated_at
      BEFORE UPDATE ON organizations
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'companies') THEN
    DROP TRIGGER IF EXISTS update_companies_updated_at ON companies;
    CREATE TRIGGER update_companies_updated_at
      BEFORE UPDATE ON companies
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'contacts') THEN
    DROP TRIGGER IF EXISTS update_contacts_updated_at ON contacts;
    CREATE TRIGGER update_contacts_updated_at
      BEFORE UPDATE ON contacts
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'deals') THEN
    DROP TRIGGER IF EXISTS update_deals_updated_at ON deals;
    CREATE TRIGGER update_deals_updated_at
      BEFORE UPDATE ON deals
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'subscriptions') THEN
    DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;
    CREATE TRIGGER update_subscriptions_updated_at
      BEFORE UPDATE ON subscriptions
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Auto-update deal last_activity_at (only if tables exist)
CREATE OR REPLACE FUNCTION update_deal_last_activity()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.deal_id IS NOT NULL THEN
    UPDATE deals 
    SET last_activity_at = NEW.occurred_at
    WHERE id = NEW.deal_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'activities') 
     AND EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'deals') THEN
    DROP TRIGGER IF EXISTS update_deal_activity_on_activity_insert ON activities;
    CREATE TRIGGER update_deal_activity_on_activity_insert
      AFTER INSERT ON activities
      FOR EACH ROW EXECUTE FUNCTION update_deal_last_activity();
  END IF;
END $$;

-- Auto-create analytics event on deal stage change (only if organization_id exists)
DO $$
BEGIN
  -- Only create function and trigger if deals table has organization_id column
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'organization_id'
  ) AND EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'activities'
  ) THEN
    -- Create function
    EXECUTE '
    CREATE OR REPLACE FUNCTION create_stage_change_event()
    RETURNS TRIGGER AS $func$
    BEGIN
      IF OLD.stage_id IS DISTINCT FROM NEW.stage_id THEN
        INSERT INTO activities (
          organization_id, deal_id, user_id, type, title, description, metadata
        ) VALUES (
          NEW.organization_id,
          NEW.id,
          COALESCE(NEW.owner_id, auth.uid()),
          ''stage_change'',
          ''Stage changed'',
          ''Deal moved to '' || COALESCE((SELECT name FROM pipeline_stages WHERE id = NEW.stage_id), ''Unknown''),
          jsonb_build_object(
            ''old_stage_id'', OLD.stage_id,
            ''new_stage_id'', NEW.stage_id
          )
        );
      END IF;
      RETURN NEW;
    END;
    $func$ LANGUAGE plpgsql;
    ';
    
    -- Create trigger
    DROP TRIGGER IF EXISTS deal_stage_change_activity ON deals;
    CREATE TRIGGER deal_stage_change_activity
      AFTER UPDATE OF stage_id ON deals
      FOR EACH ROW EXECUTE FUNCTION create_stage_change_event();
  END IF;
END $$;

-- ============================================================================
-- ENABLE REALTIME (only if tables exist)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'deals') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE deals;
  END IF;
  
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'activities') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE activities;
  END IF;
  
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'contacts') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE contacts;
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Ignore errors if tables already added or publication doesn't exist
    NULL;
END $$;

-- ============================================================================
-- MIGRATION: Convert existing companies to organizations
-- ============================================================================
-- This will be handled in application code to preserve data

