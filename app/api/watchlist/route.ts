import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ tickers: [] });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ tickers: [] });
  const { data } = await sb
    .from("watchlist")
    .select("ticker")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  return NextResponse.json({ tickers: (data || []).map((r) => r.ticker) });
}

export async function POST(req: NextRequest) {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "auth_required" }, { status: 401 });

  const { ticker } = await req.json().catch(() => ({}));
  const clean = String(ticker || "").trim().toUpperCase();
  if (!clean) return NextResponse.json({ error: "invalid_ticker" }, { status: 400 });

  // Enforce the per-plan watchlist size limit (free = 5).
  const ent = await getEntitlement();
  const { count } = await sb
    .from("watchlist")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if ((count ?? 0) >= ent.plan.watchlistLimit) {
    return NextResponse.json(
      { error: "limit", message: "Watchlist limit reached. Upgrade to Pro for unlimited tickers." },
      { status: 402 }
    );
  }

  const { error } = await sb.from("watchlist").insert({ user_id: user.id, ticker: clean });
  if (error && !error.message.includes("duplicate")) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const ticker = (req.nextUrl.searchParams.get("ticker") || "").toUpperCase();
  await sb.from("watchlist").delete().eq("user_id", user.id).eq("ticker", ticker);
  return NextResponse.json({ ok: true });
}
