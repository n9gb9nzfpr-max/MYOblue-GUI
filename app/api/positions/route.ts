import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ positions: [] });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ positions: [] });
  const { data } = await sb
    .from("positions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return NextResponse.json({ positions: data || [] });
}

export async function POST(req: NextRequest) {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ error: "auth_required" }, { status: 401 });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "auth_required" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const ticker = String(body.ticker || "").trim().toUpperCase();
  const shares = Number(body.shares);
  const avg_cost = Number(body.avg_cost);
  if (!ticker || !isFinite(shares) || !isFinite(avg_cost)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const { error } = await sb.from("positions").insert({ user_id: user.id, ticker, shares, avg_cost });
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
  await sb.from("positions").delete().eq("user_id", user.id).eq("id", id);
  return NextResponse.json({ ok: true });
}
