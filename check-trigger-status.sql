-- Check trigger status (run this to see current state)
-- This should work even without owner permissions

SELECT 
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  CASE tgenabled 
    WHEN 'O' THEN 'Enabled'
    WHEN 'D' THEN 'Disabled'
    WHEN 'R' THEN 'Replica'
    WHEN 'A' THEN 'Always'
    ELSE 'Unknown'
  END as status,
  tgenabled as raw_status
FROM pg_trigger 
WHERE tgname = 'on_auth_user_created';


