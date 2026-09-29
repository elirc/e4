import Stripe from "stripe";
import { prisma } from "@/lib/db";
import { env, isDatabaseConfigured, isStripeConfigured } from "@/lib/env";

export const stripe = isStripeConfigured
  ? new Stripe(env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

export function verifyStripeWebhook(payload: string, signature: string) {
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
    throw new Error("Stripe is not configured.");
  }

  return stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);
}

export async function processStripeEvent(event: Stripe.Event) {
  if (!isDatabaseConfigured) {
    return;
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;

    await prisma.subscription.updateMany({
      where: {
        stripeSubscriptionId: subscription.id,
      },
      data: {
        status: mapStripeStatus(subscription.status),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        currentPeriodEnd: subscription.items.data[0]?.current_period_end
          ? new Date(subscription.items.data[0].current_period_end * 1000)
          : null,
      },
    });
  }
}

function mapStripeStatus(status: Stripe.Subscription.Status) {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "unpaid":
      return "unpaid";
    default:
      return "canceled";
  }
}
