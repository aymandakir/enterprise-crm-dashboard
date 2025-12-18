// Architected by Ayman Dakir (aymandakir) – 2025-12

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe, syncSubscriptionFromStripe } from "@/lib/billing/stripe";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(request: NextRequest) {
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing signature" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    logger.info("Stripe webhook received", {
      action: "stripe_webhook",
      eventType: event.type,
      eventId: event.id,
    });
  } catch (err) {
    logger.error("Stripe webhook signature verification failed", err, {
      action: "stripe_webhook",
    });
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          logger.info("Processing checkout.session.completed", {
            action: "stripe_webhook",
            eventType: event.type,
            subscriptionId: session.subscription as string,
          });
          await syncSubscriptionFromStripe(session.subscription as string);
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await syncSubscriptionFromStripe(subscription.id);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const supabase = await createServerSupabaseClient();
        await supabase
          .from("organizations")
          .update({
            subscription_status: "canceled",
            stripe_subscription_id: null,
          })
          .eq("stripe_subscription_id", subscription.id);
        break;
      }

      case "invoice.payment_failed": {
        interface StripeInvoice {
          subscription?: string | { id: string } | null;
        }
        const invoice = event.data.object as StripeInvoice;
        const supabase = await createServerSupabaseClient();
        const subscriptionId = invoice.subscription 
          ? (typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription.id)
          : null;
        if (subscriptionId) {
          await supabase
            .from("organizations")
            .update({ subscription_status: "past_due" })
            .eq("stripe_subscription_id", subscriptionId);
        }
        break;
      }

      case "invoice.payment_succeeded": {
        interface StripeInvoice {
          subscription?: string | { id: string } | null;
        }
        const invoice = event.data.object as StripeInvoice;
        const subscriptionId = invoice.subscription 
          ? (typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription.id)
          : null;
        if (subscriptionId) {
          await syncSubscriptionFromStripe(subscriptionId);
        }
        break;
      }

    }

    logger.info("Stripe webhook processed successfully", {
      action: "stripe_webhook",
      eventType: event.type,
      eventId: event.id,
    });
    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error("Stripe webhook handler error", error, {
      action: "stripe_webhook",
      eventType: event.type,
      eventId: event.id,
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Webhook handler failed",
      },
      { status: 500 }
    );
  }
}

