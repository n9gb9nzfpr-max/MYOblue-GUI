"use client";

import { useState, useEffect, useCallback } from "react";
import { T } from "@/lib/theme";
import { fetchMultipleQuotes } from "@/lib/quotes";
import type { Quote } from "@/lib/types";
import { Spinner, PriceChange } from "@/components/ui";

const DEFAULT_TICKERS = ["NVDA", "MU", "AAPL", "AMD", "TSLA", "META"];

// ─── Home / Watchlist ─────────────────────────────────────────────────────────
function HomeScreen({ onAnalyze }: { onAnalyze: (t: string) => void }) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [ts, setTs] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await fetchMultipleQuotes(DEFAULT_TICKERS);
    setQuotes(data);
    setTs(new Date().toLocaleTimeString());
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const up = quotes.filter((q) => parseFloat(q.changePct || "0") >= 0).length;
  const down = quotes.filter((q) => parseFloat(q.changePct || "0") < 0).length;

  return (
    <div style={{ padding: "0 0 90px" }}>
      <div
        style={{
          background: T.surface,
          borderBottom: `1px solid ${T.border}`,
          padding: "10px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          <span style={{ color: T.green, fontSize: 12, fontWeight: 700 }}>
            ▲ {up} UP
          </span>
          <span style={{ color: T.red, fontSize: 12, fontWeight: 700 }}>
            ▼ {down} DOWN
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {loading && <Spinner size={12} />}
          <span style={{ color: T.muted, fontSize: 11 }}>
            {ts ? `Updated ${ts}` : "Loading..."}
          </span>
          <button
            onClick={refresh}
            style={{
              background: "none",
              border: `1px solid ${T.dim}`,
              borderRadius: 4,
              padding: "2px 8px",
              color: T.muted,
              fontSize: 10,
              cursor: "pointer",
            }}
          >
            ↻
          </button>
        </div>
      </div>

      <div style={{ padding: "16px 16px 0" }}>
        <div
          onClick={() => onAnalyze("")}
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
          <span style={{ color: T.muted, fontSize: 14 }}>
            Search any ticker...
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <span
            style={{
              color: T.muted,
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 2,
            }}
          >
            WATCHLIST · LIVE
          </span>
          <span style={{ color: T.green, fontSize: 11, fontWeight: 600 }}>
            Live Quotes
          </span>
        </div>

        {loading && quotes.length === 0 ? (
          <div
            style={{ display: "flex", justifyContent: "center", padding: 48 }}
          >
            <Spinner size={28} />
          </div>
        ) : (
          quotes.map((q, i) => {
            const isUp = parseFloat(q.changePct || "0") >= 0;
            return (
              <div
                key={i}
                onClick={() => onAnalyze(q.ticker)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "14px 4px",
                  borderBottom: `1px solid ${T.dim}`,
                  cursor: "pointer",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: 12 }}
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
                    {q.ticker.slice(0, 3)}
                  </div>
                  <div>
                    <div
                      style={{
                        color: T.text,
                        fontWeight: 700,
                        fontSize: 15,
                        fontFamily: "monospace",
                      }}
                    >
                      {q.ticker}
                    </div>
                    <div
                      style={{
                        color: T.textSub,
                        fontSize: 11,
                        marginTop: 2,
                      }}
                    >
                      {q.name?.split(" ").slice(0, 3).join(" ")}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      color: T.text,
                      fontWeight: 700,
                      fontSize: 15,
                      fontFamily: "monospace",
                    }}
                  >
                    ${q.price}
                  </div>
                  <PriceChange pct={q.changePct} size="sm" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ─── Placeholder screen (AI backend wired in Section 3) ────────────────────────
function ComingSoon({ title, note }: { title: string; note: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "80px 24px",
        gap: 12,
        textAlign: "center",
      }}
    >
      <div style={{ color: T.green, fontSize: 36, fontFamily: "monospace" }}>
        {">"}_
      </div>
      <div
        style={{
          color: T.text,
          fontSize: 18,
          fontWeight: 900,
          fontFamily: "monospace",
          letterSpacing: 1,
        }}
      >
        {title}
      </div>
      <div
        style={{
          color: T.textSub,
          fontSize: 13,
          lineHeight: 1.6,
          maxWidth: 320,
        }}
      >
        {note}
      </div>
      <div
        style={{
          marginTop: 8,
          color: T.amber,
          fontSize: 11,
          fontFamily: "monospace",
          border: `1px solid ${T.amber}40`,
          background: `${T.amber}10`,
          borderRadius: 6,
          padding: "6px 12px",
        }}
      >
        SCAFFOLDED · WIRES UP IN SECTION 3
      </div>
    </div>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────────
export default function PulseApp() {
  const [tab, setTab] = useState<"home" | "analyze" | "screener">("home");
  const [, setAnalyzeTicker] = useState("");

  const goAnalyze = (ticker = "") => {
    setAnalyzeTicker(ticker);
    setTab("analyze");
  };

  return (
    <div
      style={{
        background: T.bg,
        minHeight: "100vh",
        maxWidth: 480,
        margin: "0 auto",
        fontFamily: "-apple-system, 'SF Pro Display', sans-serif",
        color: T.text,
      }}
    >
      {/* Top bar */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          background: "rgba(0,0,0,0.96)",
          backdropFilter: "blur(20px)",
          borderBottom: `1px solid ${T.border}`,
          padding: "13px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 7,
              background: T.green,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 15,
              fontWeight: 900,
              color: "#000",
              fontFamily: "monospace",
            }}
          >
            P
          </div>
          <span
            style={{
              fontWeight: 900,
              fontSize: 18,
              color: T.text,
              letterSpacing: -0.5,
              fontFamily: "monospace",
            }}
          >
            PULSE
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: T.green,
              animation: "pulse 2s infinite",
            }}
          />
          <span
            style={{
              color: T.green,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            LIVE
          </span>
        </div>
      </div>

      {/* Content */}
      <div key={tab} style={{ animation: "fadeUp 0.25s ease" }}>
        {tab === "home" && <HomeScreen onAnalyze={goAnalyze} />}
        {tab === "analyze" && (
          <ComingSoon
            title="AI PREDICT"
            note="Enter a ticker and get a quant-grade prediction grounded in real Polygon market data, with live web-search news from Claude."
          />
        )}
        {tab === "screener" && (
          <ComingSoon
            title="AI SCREENER"
            note="Describe a trade idea in plain English and Claude screens live market data to surface matching tickers."
          />
        )}
      </div>

      {/* Bottom nav */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: "100%",
          maxWidth: 480,
          background: "rgba(0,0,0,0.97)",
          backdropFilter: "blur(20px)",
          borderTop: `1px solid ${T.border}`,
          display: "flex",
          padding: "10px 0 18px",
          zIndex: 20,
        }}
      >
        {[
          { id: "home", icon: "⌂", label: "HOME" },
          { id: "analyze", icon: "◈", label: "PREDICT" },
          { id: "screener", icon: "⊟", label: "SCREEN" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() =>
              t.id === "analyze"
                ? goAnalyze("")
                : setTab(t.id as "home" | "screener")
            }
            style={{
              flex: 1,
              background: "none",
              border: "none",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
              padding: 0,
            }}
          >
            <span
              style={{
                fontSize: 19,
                color: tab === t.id ? T.green : T.muted,
                transition: "color 0.15s",
              }}
            >
              {t.icon}
            </span>
            <span
              style={{
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: 1.5,
                color: tab === t.id ? T.green : T.muted,
                transition: "color 0.15s",
              }}
            >
              {t.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
