// Architected by Ayman Dakir (aymandakir) – 2025-12

import Stripe from "stripe";
import { createServerSupabaseClient } from "../supabase/server";
import type { OrganizationPlan } from "../validation/v2";

let stripeInstance: Stripe | null = null;

function getStripeInstance(): Stripe {
  if (!stripeInstance) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-12-15.clover",
    });
  }
  return stripeInstance;
}

export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    return getStripeInstance()[prop as keyof Stripe];
  },
});

// Stripe price IDs (set these in your Stripe dashboard)
const PRICE_IDS: Record<OrganizationPlan, string> = {
  free: "", // Free plan doesn't use Stripe
  starter: process.env.STRIPE_STARTER_PRICE_ID || "",
  pro: process.env.STRIPE_PRO_PRICE_ID || "",
  enterprise: process.env.STRIPE_ENTERPRISE_PRICE_ID || "",
};

/**
 * Create or get Stripe customer for organization.
 * 
 * This function checks if the organization already has a Stripe customer ID stored.
 * If not, it creates a new Stripe customer and saves the ID to the database.
 * 
 * **Demo Mode Safety**: This function will throw an error if called for demo organizations
 * (slug === "demo-company") to prevent accidental Stripe operations.
 * 
 * @param organizationId - UUID of the organization
 * @param organizationName - Display name for the Stripe customer
 * @param email - Optional email address for the customer
 * @returns Promise resolving to Stripe customer ID (e.g., "cus_xxx")
 * @throws Error if organization is demo mode, Stripe API fails, or database update fails
 * 
 * @example
 * ```ts
 * const customerId = await getOrCreateStripeCustomer(
 *   "org-uuid",
 *   "Acme Corp",
 *   "billing@acme.com"
 * );
 * ```
 */
export async function getOrCreateStripeCustomer(
  organizationId: string,
  organizationName: string,
  email?: string
): Promise<string> {
  const supabase = await createServerSupabaseClient();
  
  // Check if this is a demo organization (prevent Stripe operations)
  const { data: orgCheck } = await supabase
    .from("organizations")
    .select("slug, stripe_customer_id")
    .eq("id", organizationId)
    .single();
  
  if (orgCheck?.slug === "demo-company") {
    throw new Error("Cannot create Stripe customer for demo organization");
  }
  
  // Check if customer already exists
  if (orgCheck?.stripe_customer_id) {
    return orgCheck.stripe_customer_id;
  }
  
  // Create new Stripe customer
  const customer = await stripe.customers.create({
    name: organizationName,
    email,
    metadata: {
      organization_id: organizationId,
    },
  });

  // Save customer ID
  await supabase
    .from("organizations")
    .update({ stripe_customer_id: customer.id })
    .eq("id", organizationId);

  return customer.id;
}

/**
 * Create Stripe checkout session for plan upgrade.
 * 
 * This function creates a Stripe Checkout Session that allows users to upgrade
 * their organization's plan. The session includes:
 * - Customer creation/linking
 * - Per-seat pricing based on current member count
 * - Success/cancel redirect URLs
 * - Organization metadata for webhook processing
 * 
 * **Demo Mode Safety**: This function will throw an error if called for demo organizations
 * to prevent accidental Stripe checkout sessions.
 * 
 * @param organizationId - UUID of the organization
 * @param plan - Target plan: "starter" | "pro" | "enterprise"
 * @param seats - Number of seats (members) to include in subscription
 * @returns Promise resolving to Stripe Checkout Session URL
 * @throws Error if organization is demo mode, not authenticated, plan not configured, or Stripe API fails
 * 
 * @example
 * ```ts
 * const checkoutUrl = await createCheckoutSession(
 *   "org-uuid",
 *   "pro",
 *   5
 * );
 * // Redirect user to checkoutUrl
 * ```
 */
export async function createCheckoutSession(
  organizationId: string,
  plan: OrganizationPlan,
  seats: number
): Promise<string> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Not authenticated");
  }

  // Get organization
  const { data: org } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", organizationId)
    .single();

  if (!org) {
    throw new Error("Organization not found");
  }

  // Prevent Stripe operations for demo organizations
  if (org.slug === "demo-company") {
    throw new Error("Cannot create checkout session for demo organization");
  }

  const priceId = PRICE_IDS[plan];
  if (!priceId) {
    throw new Error(`Price ID not configured for plan: ${plan}`);
  }

  // Get or create Stripe customer
  const customerId = await getOrCreateStripeCustomer(
    organizationId,
    org.name,
    user.email
  );

  // Create checkout session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [
      {
        price: priceId,
        quantity: seats,
      },
    ],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard/${org.slug}/settings?upgraded=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard/${org.slug}/settings`,
    metadata: {
      organization_id: organizationId,
      plan,
    },
    subscription_data: {
      metadata: {
        organization_id: organizationId,
        plan,
      },
    },
  });

  return session.url || "";
}

/**
 * Update Stripe subscription quantity (number of seats).
 * 
 * This function updates the quantity of a Stripe subscription, typically called
 * when members are added or removed from an organization. The subscription
 * will be prorated automatically by Stripe.
 * 
 * @param subscriptionId - Stripe subscription ID (e.g., "sub_xxx")
 * @param quantity - New quantity (number of seats)
 * @returns Promise that resolves when update completes
 * @throws Error if Stripe API fails or subscription not found
 * 
 * @example
 * ```ts
 * await updateSubscriptionQuantity("sub_xxx", 10);
 * ```
 */
export async function updateSubscriptionQuantity(
  subscriptionId: string,
  quantity: number
): Promise<void> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  
  await stripe.subscriptions.update(subscriptionId, {
    items: [
      {
        id: subscription.items.data[0].id,
        quantity,
      },
    ],
  });
}

/**
 * Sync Stripe subscription data to the database.
 * 
 * This function is typically called from Stripe webhooks when subscription
 * events occur (created, updated, deleted). It:
 * - Retrieves subscription details from Stripe
 * - Updates or creates subscription record in database
 * - Updates organization's subscription status and seat limits
 * - Handles period dates, cancellation status, and metadata
 * 
 * **Note**: This function does NOT prevent demo org operations, as it's called
 * from webhooks and should process all valid Stripe events.
 * 
 * @param stripeSubscriptionId - Stripe subscription ID (e.g., "sub_xxx")
 * @returns Promise that resolves when sync completes
 * @throws Error if subscription not found, organization ID missing, or database update fails
 * 
 * @example
 * ```ts
 * // Called from webhook handler
 * await syncSubscriptionFromStripe(event.data.object.id);
 * ```
 */
export async function syncSubscriptionFromStripe(
  stripeSubscriptionId: string
): Promise<void> {
  const subscriptionResponse = await stripe.subscriptions.retrieve(stripeSubscriptionId);
  // Stripe SDK returns Response<Subscription> but we need Subscription
  // Access properties via type assertion
  interface SubscriptionData {
    id: string;
    customer: string | { id: string } | null;
    status: string;
    metadata?: { organization_id?: string; plan?: string };
    current_period_start: number;
    current_period_end: number;
    cancel_at_period_end: boolean;
    items?: {
      data?: Array<{ quantity?: number }>;
    };
  }
  const subscription = subscriptionResponse as unknown as SubscriptionData;
  const supabase = await createServerSupabaseClient();

  const organizationId = subscription.metadata?.organization_id;
  if (!organizationId) {
    throw new Error("Organization ID not found in subscription metadata");
  }

  // Extract period dates - Stripe returns timestamps as numbers
  const periodStart = subscription.current_period_start || 0;
  const periodEnd = subscription.current_period_end || 0;

  // Update or create subscription record
  const { error } = await supabase
    .from("subscriptions")
    .upsert({
      organization_id: organizationId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id || subscription.customer,
      status: subscription.status,
      plan: subscription.metadata?.plan || "starter",
      current_period_start: new Date(periodStart * 1000).toISOString(),
      current_period_end: new Date(periodEnd * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end || false,
    }, {
      onConflict: "stripe_subscription_id",
    });

  if (error) {
    throw new Error(`Failed to sync subscription: ${error.message}`);
  }

  // Update organization
  const quantity = subscription.items?.data?.[0]?.quantity || 1;
  await supabase
    .from("organizations")
    .update({
      stripe_subscription_id: subscription.id,
      subscription_status: subscription.status,
      max_seats: quantity,
    })
    .eq("id", organizationId);
}

