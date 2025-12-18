# Enterprise CRM Dashboard

AI-powered multi-tenant CRM dashboard built with Next.js 15, TypeScript, Tailwind CSS, and shadcn/ui.

**Designed & built by Ayman Dakir (@aymandakir)**

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database & Auth**: Supabase (PostgreSQL + Auth + Realtime)
- **AI**: Vercel AI SDK + OpenAI GPT-4o
- **Payments**: Stripe (test mode)

## Features

### Core Features

- **Multi-tenant Architecture**: Each company has isolated data with Row Level Security (RLS)
- **AI Lead Scoring**: Automatic lead scoring using GPT-4o with rationale
- **Realtime Pipeline**: Kanban board with drag-and-drop lead management
- **Analytics Dashboard**: Charts and insights for leads, pipeline value, and score distribution
- **Export & Reporting**: CSV export (Pro) and printable PDF reports
- **Stripe Integration**: Test-mode subscription management with Pro plan features

### Dashboard Pages

- **Overview** (`/dashboard`): KPI cards, hot leads, and recent activity
- **Leads** (`/dashboard/leads`): Kanban board and table view with drag-and-drop
- **Analytics** (`/dashboard/analytics`): Charts and filters for lead analysis
- **Settings** (`/dashboard/settings`): Company info and billing management
- **Report** (`/dashboard/report`): Printable report page (use browser Print → Save as PDF)

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- Supabase account and project
- OpenAI API key (for AI lead scoring)
- Stripe account (for payments, test mode is fine)

### Environment Variables

Create a `.env.local` file in the root directory:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key  # Optional, for seeding

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

### Database Setup

1. Create a Supabase project
2. Run the following SQL to create tables (or use Supabase SQL Editor):

```sql
-- Companies table
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  plan TEXT DEFAULT 'starter' CHECK (plan IN ('starter', 'pro')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Profiles table (linked to auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pipeline stages table
CREATE TABLE pipeline_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leads table
CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  stage_id UUID REFERENCES pipeline_stages(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company_name TEXT NOT NULL,
  value_eur NUMERIC DEFAULT 0,
  source TEXT,
  notes TEXT,
  score INTEGER DEFAULT 50 CHECK (score >= 0 AND score <= 100),
  score_rationale TEXT,
  last_contacted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- RLS Policies (simplified - adjust based on your needs)
CREATE POLICY "Users can view their company" ON companies
  FOR SELECT USING (
    id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can view their profile" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can view their company's stages" ON pipeline_stages
  FOR SELECT USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can view their company's leads" ON leads
  FOR SELECT USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can insert leads for their company" ON leads
  FOR INSERT WITH CHECK (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can update their company's leads" ON leads
  FOR UPDATE USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );
```

3. Set up a database trigger to create a profile when a user signs up (optional):

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, company_id, role)
  VALUES (
    NEW.id,
    (SELECT id FROM companies WHERE slug = 'alpha-agency' LIMIT 1),
    'admin'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and navigate to `/login` to get started.

### Demo Data

The app automatically seeds demo companies (`alpha-agency`, `beta-media`, `gamma-consulting`) on first load in development mode. You can sign up with any email/password combination.

## Project Structure

```
src/
├── app/
│   ├── dashboard/          # Dashboard pages
│   │   ├── leads/         # Leads Kanban & table
│   │   ├── analytics/     # Analytics charts
│   │   ├── settings/      # Settings & billing
│   │   └── report/        # Printable report
│   ├── api/               # API routes
│   │   ├── leads/         # Lead CRUD & scoring
│   │   └── billing/       # Stripe checkout
│   ├── login/             # Login page
│   └── credits/           # Easter egg credits page
├── lib/
│   ├── db/                # Database schema & seeding
│   ├── supabase/          # Supabase clients
│   ├── auth/              # Auth helpers
│   └── ai/                # AI lead scoring
└── components/            # Reusable components (if any)
```

## Key Features Explained

### AI Lead Scoring

When a lead is created or re-scored, the system uses GPT-4o to analyze:
- Company name and industry signals
- Lead source quality
- Contact information completeness
- Notes and context

Returns a score 0-100 with a brief rationale.

### Multi-tenant Security

All database queries are filtered by `company_id` derived from the authenticated user's profile. Supabase RLS policies enforce this at the database level.

### Realtime Updates

The leads Kanban board subscribes to Supabase Realtime changes, so multiple users see updates instantly.

### Pro Plan Features

- CSV export of leads
- AI-powered analytics summaries
- Advanced reporting features

## Development

```bash
# Type checking
npm run build

# Linting
npm run lint
```

## Production Checklist

Before deploying to production, ensure the following:

### Environment Variables

Set all required environment variables in your hosting platform (Vercel, Railway, etc.):

```env
# Supabase (Required)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key  # For admin operations

# OpenAI (Required for AI scoring)
OPENAI_API_KEY=sk-your_openai_key

# Stripe (Required for billing)
STRIPE_SECRET_KEY=sk_live_your_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_your_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Stripe Price IDs (Required for billing)
STRIPE_STARTER_PRICE_ID=price_xxx
STRIPE_PRO_PRICE_ID=price_xxx
STRIPE_ENTERPRISE_PRICE_ID=price_xxx

# App URL (Required for Stripe redirects)
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

### Supabase Setup

1. **Database Migration**:
   - Run `QUICK_FIX.sql` first (migrates existing data)
   - Then run `supabase-schema-v2.sql` (creates new schema)
   - Verify all tables exist: `organizations`, `organization_members`, `deals`, `contacts`, etc.

2. **Row Level Security (RLS)**:
   - Ensure RLS is enabled on all tables
   - Verify policies are correctly scoped to `organization_id`
   - Test with multiple organizations to ensure data isolation

3. **Realtime**:
   - Enable Realtime for `deals`, `activities`, and `contacts` tables
   - Verify Realtime subscriptions work in production

4. **Auth Configuration**:
   - Configure email auth providers
   - Set up email templates (optional)
   - Configure redirect URLs for production domain

### Stripe Setup

1. **Create Products & Prices**:
   - Create products in Stripe Dashboard: Starter, Pro, Enterprise
   - Copy Price IDs to environment variables
   - Set up per-seat pricing if needed

2. **Webhook Configuration**:
   - Create webhook endpoint in Stripe Dashboard
   - Point to: `https://your-domain.com/api/webhooks/stripe`
   - Subscribe to events:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
   - Copy webhook secret to `STRIPE_WEBHOOK_SECRET`

3. **Test Mode → Live Mode**:
   - Switch Stripe keys from test to live
   - Test checkout flow end-to-end
   - Verify webhook events are received

### Deployment Steps

1. **Build & Test Locally**:
   ```bash
   npm run build
   npm run lint
   ```

2. **Deploy to Vercel** (recommended):
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Deploy
   vercel --prod
   ```

3. **Post-Deployment**:
   - Verify all environment variables are set
   - Test authentication flow
   - Test Stripe checkout (use test mode first)
   - Monitor error logs
   - Set up error tracking (Sentry, LogRocket, etc.)

### Security Checklist

- [ ] All API routes require authentication
- [ ] RLS policies enforce organization isolation
- [ ] Stripe webhook signature verification enabled
- [ ] Environment variables not exposed to client
- [ ] CORS configured correctly
- [ ] Rate limiting enabled (consider Upstash Redis)
- [ ] Error messages don't leak sensitive info

### Monitoring & Logging

- Set up error tracking (Sentry recommended)
- Monitor Stripe webhook delivery
- Track API response times
- Set up alerts for failed payments
- Monitor database query performance

### Demo Mode

For quick demos or portfolio showcases, use the demo seeding endpoint:

```bash
# After authentication, POST to:
POST /api/demo/seed

# Creates a demo organization with:
# - Sample deals across pipeline stages
# - Sample contacts and companies
# - Pre-configured pipeline stages
```

## Deployment

The app is ready to deploy on Vercel. Make sure to set all environment variables in your Vercel project settings.

## License

MIT

---

**Built with ❤️ by Ayman Dakir (@aymandakir)**
