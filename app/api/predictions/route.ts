import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sb = getServerSupabase();
  if (!sb) return NextResponse.json({ predictions: [] });
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ predictions: [] });

  // Prediction history is a Pro feature.
  const ent = await getEntitlement();
  if (!ent.plan.history) return NextResponse.json({ predictions: [], locked: true });

  const { data } = await sb
    .from("predictions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  return NextResponse.json({ predictions: data || [] });
}
