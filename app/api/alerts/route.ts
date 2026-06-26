import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ alerts: [] });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ alerts: [] });
  const { data } = await sb
    .from("alerts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return NextResponse.json({ alerts: data || [] });
}

export async function POST(req: NextRequest) {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "auth_required" }, { status: 401 });

  // Alerts are a Pro feature.
  const ent = await getEntitlement();
  if (!ent.plan.alerts) {
    return NextResponse.json(
      { error: "limit", message: "Alerts are a Pro feature. Upgrade to set price & signal alerts." },
      { status: 402 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const ticker = String(body.ticker || "").trim().toUpperCase();
  const type = String(body.type || "");
  const threshold = body.threshold != null ? Number(body.threshold) : null;
  if (!ticker || !["price_above", "price_below", "signal_change"].includes(type)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const { error } = await sb.from("alerts").insert({
    user_id: user.id,
    ticker,
    type,
    threshold,
    active: true,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") || "";
  await sb.from("alerts").delete().eq("user_id", user.id).eq("id", id);
  return NextResponse.json({ ok: true });
}
