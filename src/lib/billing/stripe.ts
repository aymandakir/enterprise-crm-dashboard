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
 * Create or get Stripe customer for organization
 */
export async function getOrCreateStripeCustomer(
  organizationId: string,
  organizationName: string,
  email?: string
): Promise<string> {
  const supabase = await createServerSupabaseClient();
  
  // Check if customer already exists
  const { data: org } = await supabase
    .from("organizations")
    .select("stripe_customer_id")
    .eq("id", organizationId)
    .single();

  if (org?.stripe_customer_id) {
    return org.stripe_customer_id;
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
 * Create checkout session for plan upgrade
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
 * Update subscription quantity (seats)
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
 * Sync Stripe subscription to database
 */
export async function syncSubscriptionFromStripe(
  stripeSubscriptionId: string
): Promise<void> {
  const subscription = await stripe.subscriptions.retrieve(stripeSubscriptionId) as any;
  const supabase = await createServerSupabaseClient();

  const organizationId = subscription.metadata?.organization_id;
  if (!organizationId) {
    throw new Error("Organization ID not found in subscription metadata");
  }

  // Update or create subscription record
  const { error } = await supabase
    .from("subscriptions")
    .upsert({
      organization_id: organizationId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id || subscription.customer,
      status: subscription.status,
      plan: subscription.metadata?.plan || "starter",
      current_period_start: new Date((subscription.current_period_start || 0) * 1000).toISOString(),
      current_period_end: new Date((subscription.current_period_end || 0) * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end || false,
    }, {
      onConflict: "stripe_subscription_id",
    });

  if (error) {
    throw new Error(`Failed to sync subscription: ${error.message}`);
  }

  // Update organization
  const quantity = subscription.items.data[0]?.quantity || 1;
  await supabase
    .from("organizations")
    .update({
      stripe_subscription_id: subscription.id,
      subscription_status: subscription.status,
      max_seats: quantity,
    })
    .eq("id", organizationId);
}

