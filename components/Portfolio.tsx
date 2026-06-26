"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { T } from "@/lib/theme";
import { useAuth } from "@/lib/useAuth";
import { fetchQuotes } from "@/lib/client-api";
import { Spinner, Card, SectionLabel, StatRow } from "./ui";
import type { Position, PredictionRecord, Quote } from "@/lib/types";

export function Portfolio() {
  const { user, loading: authLoading, configured } = useAuth();
  const [positions, setPositions] = useState<Position[]>([]);
  const [predictions, setPredictions] = useState<PredictionRecord[]>([]);
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ ticker: "", shares: "", avg_cost: "" });

  const load = async () => {
    setLoading(true);
    const [pRes, prRes] = await Promise.all([fetch("/api/positions"), fetch("/api/predictions")]);
    const pos = (await pRes.json()).positions || [];
    const preds = (await prRes.json()).predictions || [];
    setPositions(pos);
    setPredictions(preds);
    const tickers = Array.from(
      new Set([...pos.map((p: Position) => p.ticker), ...preds.map((p: PredictionRecord) => p.ticker)])
    );
    if (tickers.length) {
      const qs = await fetchQuotes(tickers as string[]);
      const map: Record<string, Quote> = {};
      qs.forEach((q) => (map[q.ticker] = q));
      setQuotes(map);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) load();
    else if (!authLoading) setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const totals = useMemo(() => {
    let value = 0;
    let cost = 0;
    for (const p of positions) {
      const price = Number(quotes[p.ticker]?.price || p.avg_cost);
      value += price * p.shares;
      cost += p.avg_cost * p.shares;
    }
    return { value, cost, pnl: value - cost, pct: cost ? ((value - cost) / cost) * 100 : 0 };
  }, [positions, quotes]);

  // AI signal accuracy: did the price move the way the signal predicted?
  const accuracy = useMemo(() => {
    let graded = 0;
    let correct = 0;
    for (const pr of predictions) {
      const entry = pr.price_at_prediction;
      const now = Number(quotes[pr.ticker]?.price);
      if (!entry || !now || pr.signal === "NEUTRAL") continue;
      graded++;
      const wentUp = now > entry;
      if ((pr.signal === "BULLISH" && wentUp) || (pr.signal === "BEARISH" && !wentUp)) correct++;
    }
    return { graded, correct, pct: graded ? Math.round((correct / graded) * 100) : null };
  }, [predictions, quotes]);

  const add = async () => {
    const ticker = form.ticker.trim().toUpperCase();
    const shares = Number(form.shares);
    const avg_cost = Number(form.avg_cost);
    if (!ticker || !shares || !avg_cost) return;
    await fetch("/api/positions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker, shares, avg_cost }),
    });
    setForm({ ticker: "", shares: "", avg_cost: "" });
    load();
  };

  const remove = async (id: string) => {
    await fetch(`/api/positions?id=${id}`, { method: "DELETE" });
    load();
  };

  if (!configured) {
    return <NeedsConfig feature="Portfolio tracking" />;
  }
  if (authLoading || loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 64 }}>
        <Spinner size={28} />
      </div>
    );
  }
  if (!user) {
    return <NeedsAuth feature="track positions, P&L, and AI signal accuracy" />;
  }

  const pnlUp = totals.pnl >= 0;

  return (
    <div style={{ padding: "16px 16px 90px" }}>
      <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, marginBottom: 8 }}>PORTFOLIO</div>

      {/* Summary */}
      <div
        style={{
          background: T.card,
          border: `1px solid ${pnlUp ? T.green : T.red}40`,
          borderLeft: `3px solid ${pnlUp ? T.green : T.red}`,
          borderRadius: 12,
          padding: 18,
          marginBottom: 12,
        }}
      >
        <div style={{ color: T.muted, fontSize: 10, letterSpacing: 1, textTransform: "uppercase" }}>Total Value</div>
        <div style={{ color: T.text, fontSize: 30, fontWeight: 900, fontFamily: "monospace", margin: "4px 0" }}>
          ${totals.value.toFixed(2)}
        </div>
        <div style={{ color: pnlUp ? T.green : T.red, fontSize: 14, fontWeight: 700, fontFamily: "monospace" }}>
          {pnlUp ? "▲ +" : "▼ "}${Math.abs(totals.pnl).toFixed(2)} ({pnlUp ? "+" : ""}
          {totals.pct.toFixed(2)}%)
        </div>
      </div>

      {/* AI accuracy */}
      <Card>
        <SectionLabel text="AI Signal Accuracy" />
        <StatRow
          label="Hit Rate"
          value={accuracy.pct != null ? `${accuracy.pct}%` : "Not enough data"}
          valueColor={accuracy.pct == null ? T.muted : accuracy.pct >= 50 ? T.green : T.red}
        />
        <StatRow label="Graded Predictions" value={accuracy.graded} />
        <StatRow label="Correct Calls" value={accuracy.correct} valueColor={T.green} />
      </Card>

      {/* Add position */}
      <Card>
        <SectionLabel text="Add Position" />
        <div style={{ display: "flex", gap: 6 }}>
          {[
            { k: "ticker", ph: "TICKER", w: 1.2 },
            { k: "shares", ph: "Shares", w: 1 },
            { k: "avg_cost", ph: "Avg $", w: 1 },
          ].map(({ k, ph, w }) => (
            <input
              key={k}
              value={(form as Record<string, string>)[k]}
              onChange={(e) =>
                setForm({ ...form, [k]: k === "ticker" ? e.target.value.toUpperCase() : e.target.value })
              }
              placeholder={ph}
              style={{
                flex: w,
                background: T.surface,
                border: `1px solid ${T.border}`,
                borderRadius: 8,
                padding: "10px",
                color: T.text,
                fontSize: 13,
                fontFamily: "monospace",
                outline: "none",
                minWidth: 0,
              }}
            />
          ))}
          <button
            onClick={add}
            style={{
              background: T.green,
              color: "#000",
              border: "none",
              borderRadius: 8,
              padding: "0 14px",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            +
          </button>
        </div>
      </Card>

      {/* Positions */}
      <Card>
        <SectionLabel text="Positions" />
        {positions.length === 0 && (
          <div style={{ color: T.muted, fontSize: 13, padding: "8px 0" }}>No positions yet. Add one above.</div>
        )}
        {positions.map((p) => {
          const price = Number(quotes[p.ticker]?.price || p.avg_cost);
          const pnl = (price - p.avg_cost) * p.shares;
          const up = pnl >= 0;
          return (
            <div
              key={p.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 0",
                borderBottom: `1px solid ${T.dim}`,
              }}
            >
              <div>
                <Link
                  href={`/predict/${p.ticker}`}
                  style={{ color: T.text, fontWeight: 700, fontFamily: "monospace", textDecoration: "none" }}
                >
                  {p.ticker}
                </Link>
                <div style={{ color: T.textSub, fontSize: 11 }}>
                  {p.shares} @ ${p.avg_cost}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: T.text, fontFamily: "monospace", fontWeight: 700 }}>${price.toFixed(2)}</div>
                  <div style={{ color: up ? T.green : T.red, fontSize: 12, fontFamily: "monospace" }}>
                    {up ? "+" : ""}
                    {pnl.toFixed(2)}
                  </div>
                </div>
                <button
                  onClick={() => remove(p.id)}
                  style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 15 }}
                >
                  ×
                </button>
              </div>
            </div>
          );
        })}
      </Card>
    </div>
  );
}

export function NeedsAuth({ feature }: { feature: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "72px 24px", gap: 12, textAlign: "center" }}>
      <div style={{ color: T.green, fontSize: 34, fontFamily: "monospace" }}>◈</div>
      <div style={{ color: T.text, fontSize: 16, fontWeight: 800 }}>Sign in to {feature}</div>
      <Link
        href="/login"
        style={{ background: T.green, color: "#000", fontWeight: 800, borderRadius: 8, padding: "10px 20px", textDecoration: "none", fontFamily: "monospace" }}
      >
        Sign in →
      </Link>
    </div>
  );
}

export function NeedsConfig({ feature }: { feature: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "72px 24px", gap: 12, textAlign: "center" }}>
      <div style={{ color: T.amber, fontSize: 34, fontFamily: "monospace" }}>⚙</div>
      <div style={{ color: T.text, fontSize: 16, fontWeight: 800 }}>{feature} needs setup</div>
      <div style={{ color: T.textSub, fontSize: 13, maxWidth: 320, lineHeight: 1.6 }}>
        Add your Supabase keys to <code style={{ color: T.green }}>.env.local</code> to enable accounts, watchlists, history, and alerts.
      </div>
    </div>
  );
}
