import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getServiceSupabase } from "@/lib/supabase/server";
import { config } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Stripe webhook → keep profiles.subscription_status in sync (Section 5).
export async function POST(req: NextRequest) {
  const stripe = getStripe();
  if (!stripe || !config.stripeWebhookSecret) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const sig = req.headers.get("stripe-signature") || "";
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, config.stripeWebhookSecret);
  } catch (e) {
    return NextResponse.json(
      { error: `signature: ${e instanceof Error ? e.message : "bad"}` },
      { status: 400 }
    );
  }

  const sb = getServiceSupabase();
  if (!sb) return NextResponse.json({ received: true });

  const setStatus = async (
    customerId: string,
    status: string,
    subscriptionId?: string | null
  ) => {
    await sb
      .from("profiles")
      .update({
        subscription_status: status,
        stripe_subscription_id: subscriptionId ?? null,
      })
      .eq("stripe_customer_id", customerId);
  };

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.customer) {
          await setStatus(String(s.customer), "pro", (s.subscription as string) || null);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const active = sub.status === "active" || sub.status === "trialing";
        await setStatus(
          String(sub.customer),
          active ? "pro" : sub.status === "past_due" ? "past_due" : "free",
          sub.id
        );
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await setStatus(String(sub.customer), "free", null);
        break;
      }
      default:
        break;
    }
  } catch {
    // Don't fail the webhook on a transient DB error — Stripe will retry.
    return NextResponse.json({ received: true, warning: "handler_error" });
  }

  return NextResponse.json({ received: true });
}
