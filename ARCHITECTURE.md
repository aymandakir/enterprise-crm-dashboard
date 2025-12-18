# Enterprise CRM SaaS - Architecture Plan

## Overview
Production-grade multi-tenant CRM SaaS with AI lead scoring, analytics, and Stripe billing.

## Database Schema Evolution

### Current State
- `companies` - Basic org structure
- `profiles` - User profiles linked to single company
- `pipeline_stages` - Customizable stages per company
- `leads` - Basic lead records with AI score

### Enhanced Schema (Production-Ready)

#### 1. Organizations (Workspaces)
```sql
organizations (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro', 'enterprise')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  subscription_status TEXT, -- active, trialing, past_due, canceled
  trial_ends_at TIMESTAMPTZ,
  seats INTEGER DEFAULT 1,
  max_seats INTEGER DEFAULT 1, -- based on plan
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
```

#### 2. Organization Members (Multi-User Support)
```sql
organization_members (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  user_id UUID REFERENCES auth.users(id),
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  invited_by UUID REFERENCES auth.users(id),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ
)
```

#### 3. Contacts & Companies (Separate Entities)
```sql
contacts (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  job_title TEXT,
  company_id UUID REFERENCES companies(id),
  owner_id UUID REFERENCES auth.users(id), -- assigned rep
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

companies (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  name TEXT NOT NULL,
  website TEXT,
  industry TEXT,
  size TEXT, -- small, medium, large, enterprise
  annual_revenue NUMERIC,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
```

#### 4. Deals (Enhanced Leads)
```sql
deals (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  name TEXT NOT NULL,
  contact_id UUID REFERENCES contacts(id),
  company_id UUID REFERENCES companies(id),
  stage_id UUID REFERENCES pipeline_stages(id),
  owner_id UUID REFERENCES auth.users(id),
  value NUMERIC DEFAULT 0,
  currency TEXT DEFAULT 'EUR',
  probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
  expected_close_date DATE,
  source TEXT,
  score INTEGER DEFAULT 50 CHECK (score >= 0 AND score <= 100),
  score_rationale TEXT,
  score_updated_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  closed_won BOOLEAN DEFAULT FALSE
)
```

#### 5. Activities (Activity Log)
```sql
activities (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  deal_id UUID REFERENCES deals(id),
  contact_id UUID REFERENCES contacts(id),
  user_id UUID REFERENCES auth.users(id),
  type TEXT NOT NULL CHECK (type IN ('call', 'email', 'meeting', 'note', 'task', 'stage_change', 'score_update')),
  title TEXT NOT NULL,
  description TEXT,
  metadata JSONB, -- flexible storage for type-specific data
  occurred_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ
)
```

#### 6. AI Scoring Metadata
```sql
deal_scoring_history (
  id UUID PRIMARY KEY,
  deal_id UUID REFERENCES deals(id),
  score INTEGER NOT NULL,
  rationale TEXT,
  factors JSONB, -- store scoring factors for analysis
  model_version TEXT,
  calculated_at TIMESTAMPTZ DEFAULT NOW()
)
```

#### 7. Analytics Events (for Performance Tracking)
```sql
analytics_events (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  event_type TEXT NOT NULL, -- deal_created, deal_won, deal_lost, stage_changed, etc.
  deal_id UUID REFERENCES deals(id),
  user_id UUID REFERENCES auth.users(id),
  metadata JSONB,
  occurred_at TIMESTAMPTZ DEFAULT NOW()
)
```

#### 8. Stripe Billing
```sql
subscriptions (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  stripe_subscription_id TEXT UNIQUE,
  stripe_customer_id TEXT,
  status TEXT NOT NULL,
  plan TEXT NOT NULL,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

subscription_usage (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  seats_used INTEGER DEFAULT 0,
  deals_count INTEGER DEFAULT 0,
  contacts_count INTEGER DEFAULT 0,
  ai_scoring_calls INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ
)
```

## File Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── signup/
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   │   ├── [orgSlug]/          # Org-scoped routes
│   │   │   │   ├── layout.tsx       # Org switcher + nav
│   │   │   │   ├── page.tsx         # Overview
│   │   │   │   ├── deals/
│   │   │   │   ├── contacts/
│   │   │   │   ├── companies/
│   │   │   │   ├── analytics/
│   │   │   │   └── settings/
│   │   │   └── select-org/         # Org selection page
│   │   └── api/
│   │       ├── orgs/
│   │       ├── deals/
│   │       ├── contacts/
│   │       ├── activities/
│   │       ├── ai/
│   │       └── billing/
│   ├── api/webhooks/
│   │   └── stripe/
│   └── layout.tsx
├── lib/
│   ├── db/
│   │   ├── organizations.ts
│   │   ├── members.ts
│   │   ├── deals.ts
│   │   ├── contacts.ts
│   │   ├── companies.ts
│   │   ├── activities.ts
│   │   ├── analytics.ts
│   │   └── scoring.ts
│   ├── auth/
│   │   ├── getCurrentUser.ts
│   │   ├── getCurrentOrg.ts
│   │   └── requireRole.ts
│   ├── ai/
│   │   ├── scoreDeal.ts
│   │   └── batchScoreDeals.ts
│   ├── billing/
│   │   ├── stripe.ts
│   │   ├── plans.ts
│   │   └── usage.ts
│   └── analytics/
│       ├── metrics.ts
│       └── charts.ts
├── components/
│   ├── org/
│   │   ├── org-switcher.tsx
│   │   └── org-selector.tsx
│   ├── deals/
│   │   ├── deal-kanban.tsx
│   │   ├── deal-table.tsx
│   │   └── deal-form.tsx
│   ├── contacts/
│   ├── analytics/
│   └── billing/
└── server-actions/
    ├── deals.ts
    ├── contacts.ts
    └── orgs.ts
```

## Implementation Steps

1. **Database Schema Migration**
   - Create new tables
   - Migrate existing data
   - Update RLS policies

2. **Multi-Tenant Auth & Org Selection**
   - Update auth flow for multiple orgs
   - Org switcher component
   - Context for current org

3. **Deals & Pipeline**
   - Enhanced Kanban board
   - Deal management
   - Activity logging

4. **Contacts & Companies**
   - Contact management
   - Company management
   - Relationship mapping

5. **AI Lead Scoring**
   - Enhanced scoring algorithm
   - Scheduled recalculation
   - Scoring history

6. **Analytics**
   - Advanced dashboards
   - Rep performance
   - Sales velocity
   - Conversion funnels

7. **Stripe Integration**
   - Per-seat pricing
   - Free trial
   - Plan limits
   - Usage tracking

## Key Design Decisions

1. **Multi-Org Support**: Users can belong to multiple orgs, select active org
2. **Deal-Centric**: Deals are the primary entity, linked to contacts/companies
3. **Activity Log**: All actions tracked for audit and analytics
4. **AI Scoring**: Historical data + ML factors, recalculated daily
5. **Stripe**: Per-seat pricing with usage-based limits
6. **RLS**: Strict row-level security for all tables


