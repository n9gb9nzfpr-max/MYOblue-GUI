"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { BRAND } from "@/lib/brand";
import { useLiveQuotes } from "@/lib/useLiveQuotes";
import { useAuth } from "@/lib/useAuth";
import { Spinner, PriceChange } from "./ui";
import type { Quote } from "@/lib/types";

const LS_KEY = "divine_watchlist";

function loadLocal(): string[] {
  if (typeof window === "undefined") return BRAND.defaultTickers.slice();
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return BRAND.defaultTickers.slice();
}

function MarketOverview() {
  const { list } = useLiveQuotes(BRAND.marketOverview.slice());
  return (
    <div style={{ display: "flex", gap: 8, padding: "12px 16px 4px" }}>
      {BRAND.marketOverview.map((sym) => {
        const q = list.find((x) => x.ticker === sym);
        const up = parseFloat(q?.changePct || "0") >= 0;
        return (
          <div
            key={sym}
            style={{
              flex: 1,
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 9,
              padding: "10px 12px",
            }}
          >
            <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 1 }}>{sym}</div>
            <div style={{ color: T.text, fontSize: 15, fontWeight: 700, fontFamily: "monospace" }}>
              {q?.price ? `$${q.price}` : "—"}
            </div>
            {q?.changePct != null && (
              <span style={{ color: up ? T.green : T.red, fontSize: 11, fontWeight: 700, fontFamily: "monospace" }}>
                {up ? "+" : ""}
                {q.changePct}%
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const [tickers, setTickers] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  // Load watchlist: from Supabase when signed in, else localStorage.
  const load = useCallback(async () => {
    if (user) {
      const res = await fetch("/api/watchlist");
      const data = await res.json();
      setTickers(data.tickers?.length ? data.tickers : BRAND.defaultTickers.slice());
    } else {
      setTickers(loadLocal());
    }
    setReady(true);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const { quotes, updatedAt } = useLiveQuotes(ready ? tickers : []);

  const remove = async (t: string) => {
    const next = tickers.filter((x) => x !== t);
    setTickers(next);
    if (user) await fetch(`/api/watchlist?ticker=${t}`, { method: "DELETE" });
    else localStorage.setItem(LS_KEY, JSON.stringify(next));
  };

  const live = tickers.map((t) => quotes[t]).filter(Boolean) as Quote[];
  const up = live.filter((q) => parseFloat(q.changePct || "0") >= 0).length;
  const down = live.length - up;

  return (
    <div style={{ padding: "0 0 90px" }}>
      {/* Market overview */}
      <MarketOverview />

      {/* Up/down + updated */}
      <div
        style={{
          padding: "8px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          <span style={{ color: T.green, fontSize: 12, fontWeight: 700 }}>▲ {up} UP</span>
          <span style={{ color: T.red, fontSize: 12, fontWeight: 700 }}>▼ {down} DOWN</span>
        </div>
        <span style={{ color: T.muted, fontSize: 11 }}>
          {updatedAt ? `Updated ${new Date(updatedAt).toLocaleTimeString()}` : "Loading…"}
        </span>
      </div>

      <div style={{ padding: "4px 16px 0" }}>
        {/* Search */}
        <div
          onClick={() => router.push("/predict")}
          style={{
            background: T.surface,
            border: `1px solid ${T.border}`,
            borderRadius: 10,
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            cursor: "pointer",
            marginBottom: 20,
          }}
        >
          <span style={{ color: T.muted, fontSize: 16 }}>⌕</span>
          <span style={{ color: T.muted, fontSize: 14 }}>Search any ticker…</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2 }}>WATCHLIST · LIVE</span>
          <span style={{ color: T.green, fontSize: 11, fontWeight: 600 }}>Real-time</span>
        </div>

        {!ready ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
            <Spinner size={28} />
          </div>
        ) : (
          tickers.map((t) => {
            const q = quotes[t];
            const isUp = parseFloat(q?.changePct || "0") >= 0;
            return (
              <div
                key={t}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "14px 4px",
                  borderBottom: `1px solid ${T.dim}`,
                }}
              >
                <div
                  onClick={() => router.push(`/predict/${t}`)}
                  style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", flex: 1 }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 8,
                      background: isUp ? T.greenBg : T.redBg,
                      border: `1px solid ${isUp ? T.green : T.red}30`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      fontWeight: 900,
                      color: isUp ? T.green : T.red,
                      fontFamily: "monospace",
                    }}
                  >
                    {t.slice(0, 3)}
                  </div>
                  <div>
                    <div style={{ color: T.text, fontWeight: 700, fontSize: 15, fontFamily: "monospace" }}>{t}</div>
                    <div style={{ color: T.textSub, fontSize: 11, marginTop: 2 }}>
                      {q?.name?.split(" ").slice(0, 3).join(" ") || "—"}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: T.text, fontWeight: 700, fontSize: 15, fontFamily: "monospace" }}>
                      {q?.price ? `$${q.price}` : "—"}
                    </div>
                    {q?.changePct != null && <PriceChange pct={q.changePct} size="sm" />}
                  </div>
                  <button
                    onClick={() => remove(t)}
                    aria-label={`Remove ${t}`}
                    style={{
                      background: "none",
                      border: "none",
                      color: T.muted,
                      fontSize: 16,
                      cursor: "pointer",
                      padding: "0 2px",
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
