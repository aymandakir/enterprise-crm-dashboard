# Database Migration Instructions

## Current Status

Your database is using the **old schema** (`companies`, `profiles`, `leads`), but the code expects the **new schema** (`organizations`, `organization_members`, `deals`).

## Option 1: Run New Schema (Recommended)

1. **Backup your database** (important!)

2. **Run the new schema** in Supabase SQL Editor:
   - Open Supabase Dashboard → SQL Editor
   - Copy and paste the contents of `supabase-schema-v2.sql`
   - Run it

3. **Migrate existing data** (run this after step 2):

```sql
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
  created_at
FROM companies
ON CONFLICT (id) DO NOTHING;

-- Migrate profiles to organization_members
INSERT INTO organization_members (organization_id, user_id, role, joined_at, created_at)
SELECT 
  company_id,
  id,
  role,
  created_at,
  created_at
FROM profiles
ON CONFLICT (organization_id, user_id) DO NOTHING;

-- Migrate leads to deals
INSERT INTO deals (
  id, organization_id, name, stage_id, owner_id, value, currency,
  source, notes, score, score_rationale, last_activity_at,
  created_at, updated_at
)
SELECT 
  l.id,
  l.company_id,
  l.name,
  l.stage_id,
  NULL, -- owner_id (can be set later)
  COALESCE(l.value_eur, 0),
  'EUR',
  l.source,
  l.notes,
  COALESCE(l.score, 50),
  l.score_rationale,
  l.last_contacted_at,
  l.created_at,
  COALESCE(l.updated_at, l.created_at)
FROM leads l
ON CONFLICT (id) DO NOTHING;
```

4. **Update organization slugs** (if needed):
   - Make sure each organization has a unique slug
   - Update slugs manually if there are conflicts

## Option 2: Use Old Schema (Temporary)

The code now has fallback support for the old schema. You can continue using the old routes:
- `/dashboard` (old overview)
- `/dashboard/leads` (old leads)
- `/dashboard/analytics` (old analytics)
- `/dashboard/settings` (old settings)

However, new features (org switching, enhanced deals, etc.) won't work until you migrate.

## Verification

After migration, verify:

1. Organizations exist:
```sql
SELECT COUNT(*) FROM organizations;
```

2. Organization members exist:
```sql
SELECT COUNT(*) FROM organization_members;
```

3. Deals exist:
```sql
SELECT COUNT(*) FROM deals;
```

## Rollback

If something goes wrong:

1. Restore from backup
2. The old code will continue to work with the old schema

## Need Help?

If you encounter issues:
1. Check Supabase logs for SQL errors
2. Verify RLS policies are correct
3. Ensure all foreign keys are valid


