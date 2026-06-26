import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { getQuotes } from "@/lib/polygon";
import { sendAlertEmail } from "@/lib/email";
import { config } from "@/lib/config";
import type { Alert } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// ─── Alerts checker (Section 6) ────────────────────────────────────────────────
// Invoked by Vercel Cron (see vercel.json). Authorized via CRON_SECRET so it
// can't be triggered by the public. Evaluates active alerts against live prices
// and emails the owner when a condition fires.

function authorized(req: NextRequest): boolean {
  if (!config.cronSecret) return true; // allow if unset (local/dev)
  const header = req.headers.get("authorization") || "";
  const url = new URL(req.url);
  return (
    header === `Bearer ${config.cronSecret}` ||
    url.searchParams.get("secret") === config.cronSecret
  );
}

function quickSignal(changePct: number): "BULLISH" | "BEARISH" | "NEUTRAL" {
  if (changePct >= 1) return "BULLISH";
  if (changePct <= -1) return "BEARISH";
  return "NEUTRAL";
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const sb = getServiceSupabase();
  if (!sb) return NextResponse.json({ ok: true, checked: 0, note: "supabase_not_configured" });

  const { data: alerts } = await sb.from("alerts").select("*").eq("active", true);
  const list = (alerts || []) as Alert[];
  if (!list.length) return NextResponse.json({ ok: true, checked: 0, triggered: 0 });

  const tickers = Array.from(new Set(list.map((a) => a.ticker)));
  const quotes = await getQuotes(tickers);
  const byTicker = new Map(quotes.map((q) => [q.ticker, q]));

  let triggered = 0;
  for (const alert of list) {
    const q = byTicker.get(alert.ticker);
    if (!q || q.price == null) continue;
    const price = Number(q.price);
    const changePct = Number(q.changePct || 0);

    let fired = false;
    let body = "";

    if (alert.type === "price_above" && alert.threshold != null && price >= alert.threshold) {
      fired = true;
      body = `${alert.ticker} crossed above your alert level of $${alert.threshold.toFixed(2)} — now trading at $${price.toFixed(2)}.`;
    } else if (alert.type === "price_below" && alert.threshold != null && price <= alert.threshold) {
      fired = true;
      body = `${alert.ticker} dropped below your alert level of $${alert.threshold.toFixed(2)} — now trading at $${price.toFixed(2)}.`;
    } else if (alert.type === "signal_change") {
      const sig = quickSignal(changePct);
      if (alert.last_signal && alert.last_signal !== sig) {
        fired = true;
        body = `${alert.ticker} signal changed from ${alert.last_signal} to ${sig} (${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}% today).`;
      }
      if (alert.last_signal !== sig) {
        await sb.from("alerts").update({ last_signal: sig }).eq("id", alert.id);
      }
    }

    if (!fired) continue;

    // Look up the owner's email (RLS-bypassing service client).
    const { data: profile } = await sb
      .from("profiles")
      .select("email")
      .eq("id", alert.user_id)
      .single();

    if (profile?.email) {
      await sendAlertEmail({
        to: profile.email,
        ticker: alert.ticker,
        subject: `DIVINE Alert: ${alert.ticker} ${body.slice(0, 60)}`,
        body,
      });
    }

    await sb
      .from("alerts")
      .update({ active: false, triggered_at: new Date().toISOString() })
      .eq("id", alert.id);
    triggered++;
  }

  return NextResponse.json({ ok: true, checked: list.length, triggered });
}
