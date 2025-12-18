-- Enable the trigger that was disabled
-- Run this in Supabase SQL Editor

-- Enable the trigger
ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;

-- Verify it's enabled
SELECT 
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  CASE tgenabled 
    WHEN 'O' THEN 'Enabled'
    WHEN 'D' THEN 'Disabled'
    ELSE 'Other'
  END as status
FROM pg_trigger 
WHERE tgname = 'on_auth_user_created';


