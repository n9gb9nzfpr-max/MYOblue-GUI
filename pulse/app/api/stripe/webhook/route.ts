import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-02-24.acacia" });
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig  = req.headers.get("stripe-signature")!;
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createServiceClient();

  switch (event.type) {
    case "checkout.session.completed": {
      const session  = event.data.object as Stripe.Checkout.Session;
      const userId   = session.metadata?.userId;
      const custId   = session.customer as string;
      const subId    = session.subscription as string;
      if (userId) {
        await supabase.from("profiles").update({
          stripe_customer_id:      custId,
          stripe_subscription_id:  subId,
          subscription_tier:       "pro",
        }).eq("id", userId);
      }
      break;
    }
    case "customer.subscription.deleted": {
      const sub    = event.data.object as Stripe.Subscription;
      const custId = sub.customer as string;
      await supabase.from("profiles").update({ subscription_tier: "free" })
        .eq("stripe_customer_id", custId);
      break;
    }
    case "customer.subscription.updated": {
      const sub    = event.data.object as Stripe.Subscription;
      const custId = sub.customer as string;
      const tier   = sub.status === "active" ? "pro" : "free";
      await supabase.from("profiles").update({ subscription_tier: tier })
        .eq("stripe_customer_id", custId);
      break;
    }
  }

  return NextResponse.json({ received: true });
}
