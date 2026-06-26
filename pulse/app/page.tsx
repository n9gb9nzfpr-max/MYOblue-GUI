"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { Spinner }     from "@/components/ui/Spinner";
import { PriceChange } from "@/components/ui/PriceChange";
import type { Quote }  from "@/types";

const DEFAULT_TICKERS = ["NVDA", "MU", "AAPL", "AMD", "TSLA", "META"];
const MARKET_INDICES  = ["SPY", "QQQ", "VIX"];

export default function HomePage() {
  const router = useRouter();
  const [quotes,    setQuotes]    = useState<Quote[]>([]);
  const [indices,   setIndices]   = useState<Quote[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [ts,        setTs]        = useState("");
  const [search,    setSearch]    = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [watchRes, idxRes] = await Promise.all([
        fetch(`/api/quotes?tickers=${DEFAULT_TICKERS.join(",")}`),
        fetch(`/api/quotes?tickers=${MARKET_INDICES.join(",")}`),
      ]);
      const watchData = await watchRes.json();
      const idxData   = await idxRes.json();
      setQuotes(watchData.quotes  ?? []);
      setIndices(idxData.quotes   ?? []);
      setTs(new Date().toLocaleTimeString());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => void refresh(), 30_000);
    return () => clearInterval(interval);
  }, [refresh]);

  const up   = quotes.filter(q => q.changePct >= 0).length;
  const down = quotes.filter(q => q.changePct <  0).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const t = search.trim().toUpperCase();
    if (t) router.push(`/predict/${t}`);
  };

  return (
    <div>
      {/* Market Indices Bar */}
      <div
        style={{
          background:     T.surface,
          borderBottom:   `1px solid ${T.border}`,
          padding:        "10px 16px",
          display:        "flex",
          gap:            20,
          overflowX:      "auto",
        }}
      >
        {indices.map(q => (
          <div key={q.ticker} style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
            <span style={{ color: T.muted, fontSize: 11, fontFamily: "monospace", fontWeight: 700 }}>
              {q.ticker}
            </span>
            <span style={{ color: T.text, fontSize: 12, fontFamily: "monospace" }}>
              ${q.price.toFixed(2)}
            </span>
            <PriceChange pct={q.changePct} size="sm" />
          </div>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <span style={{ color: T.green, fontSize: 11, fontWeight: 700 }}>▲{up}</span>
          <span style={{ color: T.muted, fontSize: 11 }}>/</span>
          <span style={{ color: T.red,   fontSize: 11, fontWeight: 700 }}>▼{down}</span>
        </div>
      </div>

      <div style={{ padding: "16px 16px 0" }}>
        {/* Search bar */}
        <form onSubmit={handleSearch} style={{ marginBottom: 20 }}>
          <div
            style={{
              background:   T.surface,
              border:       `1px solid ${T.border}`,
              borderRadius: 10,
              padding:      "0 14px",
              display:      "flex",
              alignItems:   "center",
              gap:          10,
            }}
          >
            <span style={{ color: T.muted, fontSize: 18, flexShrink: 0 }}>⌕</span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value.toUpperCase())}
              placeholder="Search any ticker… NVDA, MU, TSLA"
              style={{
                flex:       1,
                background: "none",
                border:     "none",
                outline:    "none",
                color:      T.text,
                fontSize:   14,
                padding:    "13px 0",
                fontFamily: "monospace",
                fontWeight: 600,
                letterSpacing: 0.5,
              }}
            />
            {search && (
              <button
                type="submit"
                style={{
                  background:   T.green,
                  border:       "none",
                  borderRadius: 6,
                  padding:      "4px 12px",
                  color:        "#000",
                  fontWeight:   900,
                  fontSize:     12,
                  cursor:       "pointer",
                  fontFamily:   "monospace",
                }}
              >
                GO
              </button>
            )}
          </div>
        </form>

        {/* Watchlist header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2 }}>
            WATCHLIST · LIVE
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {loading && <Spinner size={12} />}
            <span style={{ color: T.muted, fontSize: 11 }}>{ts ? `${ts}` : "Loading…"}</span>
            <button
              onClick={() => void refresh()}
              style={{
                background:   "none",
                border:       `1px solid ${T.dim}`,
                borderRadius: 4,
                padding:      "2px 8px",
                color:        T.muted,
                fontSize:     10,
                cursor:       "pointer",
              }}
            >
              ↻
            </button>
          </div>
        </div>

        {/* Ticker list */}
        {loading && quotes.length === 0 ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
            <Spinner size={28} />
          </div>
        ) : (
          quotes.map((q, i) => {
            const isUp = q.changePct >= 0;
            return (
              <div
                key={i}
                onClick={() => router.push(`/predict/${q.ticker}`)}
                style={{
                  display:        "flex",
                  justifyContent: "space-between",
                  alignItems:     "center",
                  padding:        "14px 4px",
                  borderBottom:   `1px solid ${T.dim}`,
                  cursor:         "pointer",
                  transition:     "opacity 0.1s",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width:          42,
                      height:         42,
                      borderRadius:   8,
                      background:     isUp ? T.greenBg : T.redBg,
                      border:         `1px solid ${isUp ? T.green : T.red}30`,
                      display:        "flex",
                      alignItems:     "center",
                      justifyContent: "center",
                      fontSize:       10,
                      fontWeight:     900,
                      color:          isUp ? T.green : T.red,
                      fontFamily:     "monospace",
                    }}
                  >
                    {q.ticker.slice(0, 4)}
                  </div>
                  <div>
                    <div style={{ color: T.text, fontWeight: 700, fontSize: 15, fontFamily: "monospace" }}>
                      {q.ticker}
                    </div>
                    <div style={{ color: T.textSub, fontSize: 11, marginTop: 2 }}>
                      {q.name ? q.name.split(" ").slice(0, 3).join(" ") : q.exchange}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: T.text, fontWeight: 700, fontSize: 15, fontFamily: "monospace" }}>
                    ${q.price.toFixed(2)}
                  </div>
                  <PriceChange pct={q.changePct} size="sm" />
                </div>
              </div>
            );
          })
        )}

        {/* Quick actions */}
        <div style={{ marginTop: 24, display: "flex", gap: 10 }}>
          {[
            { label: "▶ RUN AI SCREEN",   path: "/screener" },
            { label: "◈ ANALYZE STOCK",   path: "/predict/" },
          ].map(a => (
            <button
              key={a.path}
              onClick={() => router.push(a.path)}
              style={{
                flex:         1,
                background:   T.surface,
                border:       `1px solid ${T.border}`,
                borderRadius: 10,
                padding:      "14px",
                color:        T.green,
                fontWeight:   800,
                fontSize:     11,
                cursor:       "pointer",
                fontFamily:   "monospace",
                letterSpacing: 1,
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
