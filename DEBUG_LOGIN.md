# Debugging Login Issues

## Common Issues

### 1. Session Not Persisting After Login

**Symptoms**: User signs in successfully but gets redirected back to login page.

**Possible Causes**:
- Cookies not being set properly
- Middleware not reading cookies correctly
- Session not being established

**Debug Steps**:
1. Open browser DevTools → Application → Cookies
2. Check if `sb-<project-id>-auth-token` cookie is set after login
3. Check browser console for errors
4. Check Network tab for auth requests

### 2. User Has No Organizations

**Symptoms**: Login succeeds but user is redirected back to login.

**Fix**: User needs to be added to an organization:
- Run demo seed: `POST /api/demo/seed`
- Or manually create organization and add user as member

### 3. Supabase Auth Configuration

**Check**:
- Email auth is enabled in Supabase Dashboard
- Email confirmation is disabled (for demo) or user has confirmed email
- RLS policies allow user to read their own data

### 4. Environment Variables

**Verify**:
```bash
# Check .env.local has:
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

## Testing Login Flow

1. **Sign in with existing user**:
   - Should redirect to `/dashboard`
   - Then redirect to `/dashboard/{orgSlug}`

2. **Sign in with new user**:
   - Should auto-signup
   - May need email confirmation (if enabled)
   - Should redirect to `/dashboard`
   - If no orgs, will redirect back to login

3. **Check console logs**:
   - "Sign in successful" should appear
   - "Session verified" should appear
   - Any errors will be logged

## Quick Fix: Create Demo Org

If user has no organizations, call:
```bash
POST /api/demo/seed
```

This creates a demo organization with sample data.


