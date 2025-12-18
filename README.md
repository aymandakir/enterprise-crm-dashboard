# Enterprise CRM Dashboard

AI-powered multi-tenant CRM SaaS built with Next.js 15, TypeScript, Tailwind CSS, and shadcn/ui. Production-ready with org-scoped routing, AI lead scoring, real-time updates, Stripe billing, and comprehensive analytics.

**Designed & built by Ayman Dakir (@aymandakir)**

## Tech Stack

- **Framework**: Next.js 15 (App Router, Server Components, Server Actions)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui + CSS Variables (OKLCH)
- **Database & Auth**: Supabase (PostgreSQL + Auth + Realtime + RLS)
- **AI**: Vercel AI SDK + OpenAI GPT-4o
- **Payments**: Stripe (per-seat billing, webhooks, subscriptions)
- **State Management**: React hooks + Supabase Realtime subscriptions
- **Validation**: Zod schemas
- **Forms**: React Hook Form

## Features

### Core Features

- **Multi-tenant Architecture**: Organizations with strict data isolation via Row Level Security (RLS)
- **Org-scoped Routing**: All routes use `/[orgSlug]/dashboard/*` pattern with org switcher
- **Role-based Access Control**: Owner, Admin, and Member roles with permission checks
- **AI Lead Scoring**: Multi-factor scoring (0-100) using GPT-4o with historical data analysis
- **Realtime Pipeline**: Kanban board with drag-and-drop deal management and live updates
- **Analytics Dashboard**: Real formulas for conversion rate, sales velocity, win rate, and pipeline metrics
- **Contacts & Companies**: Full CRM contact management with company relationships
- **Stripe Per-seat Billing**: Subscription management with plan limits and feature gating
- **Export & Reporting**: CSV export (Pro+) and printable PDF reports
- **Demo Mode**: Safe demo workspace seeding for quick showcases

### UX & Accessibility

- **Consistent Empty States**: Clear CTAs and helpful messaging
- **Keyboard Navigation**: Full keyboard accessibility with focus states
- **ARIA Labels**: Screen reader friendly throughout
- **Loading States**: Skeleton loaders prevent layout shift
- **Error Boundaries**: Graceful error handling with user-friendly messages
- **Dark/Light Mode**: Full theme support with OKLCH color system

### Dashboard Pages

- **Overview** (`/dashboard/[orgSlug]`): KPI cards (Total Deals, Active Deals, Win Rate, Pipeline Value), Hot Deals Today, Recent Activity
- **Deals** (`/dashboard/[orgSlug]/deals`): Kanban board and table view with drag-and-drop, search, filters, AI score badges
- **Contacts** (`/dashboard/[orgSlug]/contacts`): Contact list with search and company relationships
- **Analytics** (`/dashboard/[orgSlug]/analytics`): Charts (Deals by Stage, Score Distribution, Pipeline Value) with date/source filters, AI summary (Pro+)
- **Settings** (`/dashboard/[orgSlug]/settings`): Organization info, billing, plan limits, upgrade CTAs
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

### Demo Mode

The app includes a demo mode for quick showcases and testing:

1. **Auto-seeding**: New users automatically get a demo organization (`demo-company`) with sample data
2. **Manual seeding**: Call `POST /api/demo/seed` after authentication to create/refresh demo data
3. **Demo safeguards**: Demo workspaces are clearly marked and cannot process real Stripe payments or send emails
4. **Sample data**: Includes deals across pipeline stages, contacts, companies, and activities

**Demo Organization Features:**
- Slug: `demo-company`
- Pre-configured with Pro plan limits
- Sample deals with AI scores
- Sample contacts and companies
- Pipeline stages with probabilities

**Note**: Demo workspaces are visually marked with yellow badges and cannot be upgraded via Stripe.

## Architecture Overview

### Multi-tenant Data Model

- **Organizations**: Top-level tenant isolation
- **Organization Members**: User-org relationships with roles (owner/admin/member)
- **Deals**: Sales opportunities linked to organizations
- **Contacts & Companies**: CRM entities scoped to organizations
- **Activities**: Audit log for deal/contact changes
- **Analytics Events**: Time-series data for metrics
- **Subscriptions**: Stripe subscription sync with usage tracking

### Security

- **Row Level Security (RLS)**: All tables enforce `organization_id` isolation
- **Role-based Access**: Server-side role checks via `requireRole()`
- **Auth Context**: `getCurrentOrg()` validates user membership
- **API Routes**: All routes verify authentication and organization membership

### Key Patterns

- **Server Components**: Data fetching in page components
- **Client Components**: Interactive UI (Kanban, forms, realtime subscriptions)
- **Server Actions**: Mutations via API routes with validation
- **Realtime**: Supabase subscriptions for live updates
- **Caching**: React cache and Next.js cache for org metadata

## Project Structure

```
src/
├── app/
│   ├── dashboard/
│   │   └── [orgSlug]/     # Org-scoped routes
│   │       ├── page.tsx   # Overview
│   │       ├── deals/     # Kanban + table
│   │       ├── contacts/  # Contact list
│   │       ├── analytics/ # Charts + metrics
│   │       └── settings/  # Org + billing
│   ├── api/
│   │   ├── deals/         # Deal CRUD
│   │   ├── billing/       # Stripe checkout
│   │   ├── webhooks/      # Stripe webhooks
│   │   └── demo/          # Demo seeding
│   ├── login/             # Auth page
│   └── credits/           # Easter egg
├── lib/
│   ├── db/                # Database access layer
│   │   ├── organizations.ts
│   │   ├── deals.ts
│   │   ├── contacts.ts
│   │   ├── activities.ts
│   │   └── seed-demo.ts
│   ├── auth/
│   │   └── getCurrentOrg.ts  # Org context helper
│   ├── billing/
│   │   ├── plans.ts       # Plan limits
│   │   └── stripe.ts       # Stripe integration
│   ├── ai/
│   │   └── scoreDeal.ts   # AI scoring logic
│   ├── supabase/          # Supabase clients
│   ├── validation/        # Zod schemas
│   └── logger.ts          # Structured logging
└── components/
    ├── ui/                # Reusable UI (empty-state, etc.)
    ├── deals/             # Deal components
    ├── analytics/          # Chart components
    └── org/                # Org switcher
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

### Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables** (see `.env.local` example above)

3. **Set up database**:
   - Create a Supabase project
   - Run migration SQL scripts (see Database Setup section)
   - Enable Realtime for `deals`, `contacts`, and `activities` tables

4. **Run development server**:
   ```bash
   npm run dev
   ```

5. **Access the app**:
   - Open [http://localhost:3000](http://localhost:3000)
   - Navigate to `/login` to sign in
   - New users will automatically get a demo organization

### Demo User Instructions

1. **Sign up** with any email/password (no email confirmation required in dev mode)
2. **Auto-created demo org**: You'll be redirected to `/dashboard/demo-company`
3. **Explore features**:
   - View deals in Kanban board and table views
   - Filter and search deals
   - View analytics with real charts
   - Check contacts and companies
   - Review settings and plan limits

### Demo Seeding Instructions

To create or refresh demo data:

```bash
# After signing in, call the API endpoint:
curl -X POST http://localhost:3000/api/demo/seed \
  -H "Cookie: your-session-cookie"

# Or use the browser console:
fetch('/api/demo/seed', { method: 'POST' })
  .then(r => r.json())
  .then(console.log)
```

### Type Checking & Linting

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

The application includes a safe demo mode for quick showcases and testing:

**Auto-Seeding**: New users without organizations automatically get a demo organization (`demo-company`) with sample data.

**Manual Seeding**: Call the demo seeding endpoint after authentication:

```bash
# After authentication, POST to:
POST /api/demo/seed

# Creates a demo organization with:
# - Sample deals across pipeline stages
# - Sample contacts and companies
# - Pre-configured pipeline stages with probabilities
# - AI-scored deals
```

**Demo Mode Safeguards**:
- Demo workspaces are clearly marked with yellow badges in the UI
- Demo organizations (`slug === "demo-company"`) cannot process real Stripe payments
- Stripe checkout is blocked for demo organizations (returns 403 error)
- Demo mode is detected automatically and prevents accidental billing operations

**Demo Organization Features**:
- Slug: `demo-company`
- Pre-configured with Pro plan limits
- Sample deals with AI scores (0-100)
- Sample contacts and companies
- Pipeline stages with probabilities
- Activities and analytics events

**Note**: Demo workspaces are visually marked with yellow badges and cannot be upgraded via Stripe. All demo-related operations are logged for safety.

## Deployment

The app is ready to deploy on Vercel. Make sure to set all environment variables in your Vercel project settings.

## License

MIT

---

**Built with ❤️ by Ayman Dakir (@aymandakir)**
