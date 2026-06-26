import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getServerSupabase } from "@/lib/supabase/server";
import { config } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "billing_not_configured" }, { status: 503 });

  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "auth_required" }, { status: 401 });

  const { data: profile } = await sb
    .from("profiles")
    .select("stripe_customer_id, email")
    .eq("id", user.id)
    .single();

  let customerId = profile?.stripe_customer_id as string | undefined;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email || profile?.email || undefined,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
    await sb.from("profiles").update({ stripe_customer_id: customerId }).eq("id", user.id);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: config.stripeProPriceId, quantity: 1 }],
    success_url: `${config.appUrl}/settings?upgraded=1`,
    cancel_url: `${config.appUrl}/settings`,
    client_reference_id: user.id,
    metadata: { user_id: user.id },
  });

  return NextResponse.json({ url: session.url });
}
