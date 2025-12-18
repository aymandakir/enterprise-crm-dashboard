# Database Migration Steps

## Important: Read This First

If you have **existing data** in your database (companies, profiles, leads, pipeline_stages), follow these steps **in order**.

## Step 1: Backup Your Database

**CRITICAL**: Always backup before migration!

In Supabase Dashboard:
1. Go to Settings → Database
2. Click "Backup" or use pg_dump

## Step 2: Run Migration Script

Run `migrate-to-v2-schema.sql` **FIRST** in Supabase SQL Editor.

This script will:
- Create `organizations` table from existing `companies`
- Create `organization_members` from existing `profiles`
- Rename `company_id` → `organization_id` in existing tables
- Rename `leads` → `deals` if needed
- Add missing columns to existing tables

## Step 3: Run New Schema

After Step 2 completes successfully, run `supabase-schema-v2.sql`.

This will:
- Create any missing new tables (contacts, activities, etc.)
- Add indexes and constraints
- Set up RLS policies
- Create triggers and functions

## Step 4: Verify Migration

Run these queries to verify:

```sql
-- Check organizations were created
SELECT COUNT(*) FROM organizations;

-- Check organization_members
SELECT COUNT(*) FROM organization_members;

-- Check deals (should have organization_id, not company_id)
SELECT COUNT(*) FROM deals WHERE organization_id IS NOT NULL;

-- Check pipeline_stages
SELECT COUNT(*) FROM pipeline_stages WHERE organization_id IS NOT NULL;
```

## Troubleshooting

### Error: "column organization_id does not exist"

**Cause**: You're trying to run `supabase-schema-v2.sql` before migrating existing tables.

**Solution**: Run `migrate-to-v2-schema.sql` first, then `supabase-schema-v2.sql`.

### Error: "relation already exists"

**Cause**: Tables already exist from previous migration attempt.

**Solution**: The scripts use `CREATE TABLE IF NOT EXISTS`, so this is usually safe to ignore. If you need to start fresh:
1. Drop tables (careful - this deletes data!)
2. Restore from backup
3. Run migration scripts again

### Error: "foreign key constraint violation"

**Cause**: Data integrity issue - orphaned records.

**Solution**: Check for records pointing to non-existent companies:
```sql
-- Find orphaned leads/deals
SELECT * FROM deals WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Find orphaned profiles
SELECT * FROM profiles WHERE company_id NOT IN (SELECT id FROM organizations);
```

Fix orphaned records or delete them before continuing.

## Rollback

If something goes wrong:

1. **Restore from backup** (if you have one)
2. The old code will continue to work with old schema
3. Fix issues and try migration again

## Need Help?

Check Supabase logs for detailed error messages. Most errors are self-explanatory once you see the full message.


