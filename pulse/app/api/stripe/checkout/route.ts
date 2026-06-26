import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-02-24.acacia" });
}

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const stripe  = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode:           "subscription",
    customer:       profile?.stripe_customer_id ?? undefined,
    customer_email: profile?.stripe_customer_id ? undefined : user.email ?? undefined,
    line_items:     [{ price: process.env.STRIPE_PRO_PRICE_ID!, quantity: 1 }],
    success_url:    `${appUrl}/settings?upgraded=true`,
    cancel_url:     `${appUrl}/settings`,
    metadata:       { userId: user.id },
  });

  return NextResponse.json({ url: session.url });
}
