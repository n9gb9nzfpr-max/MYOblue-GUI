"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { streamScreen } from "@/lib/client-api";
import type { ScreenResult } from "@/lib/types";
import { Spinner, Badge, PriceChange } from "./ui";
import { UpgradeNotice } from "./Upgrade";

export function Screener() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [results, setResults] = useState<ScreenResult[] | null>(null);
  const [limit, setLimit] = useState("");
  const [error, setError] = useState("");

  const run = async () => {
    if (!query.trim() || loading) return;
    setLoading(true);
    setResults(null);
    setLimit("");
    setError("");
    setStatus("Scanning the market…");
    try {
      await streamScreen(query, (e) => {
        if (e.type === "status") setStatus(e.message);
        else if (e.type === "result" && e.results) setResults(e.results);
        else if (e.type === "limit") setLimit(e.message);
        else if (e.type === "error") setError(e.message);
      });
    } catch {
      setError("Screen failed. Try again.");
    }
    setLoading(false);
  };

  return (
    <div style={{ padding: "20px 16px 90px" }}>
      <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, marginBottom: 8 }}>AI SCREENER</div>
      <div style={{ color: T.text, fontSize: 20, fontWeight: 900, marginBottom: 4, fontFamily: "monospace" }}>
        FIND YOUR TRADE
      </div>
      <div style={{ color: T.textSub, fontSize: 13, marginBottom: 18, lineHeight: 1.5 }}>
        Describe what you&apos;re looking for. DIVINE searches live data to match it.
      </div>

      <textarea
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={
          "Examples:\n• Semiconductor earnings plays next 30 days\n• High IV stocks set for mean reversion\n• Defense names with institutional accumulation\n• AI infrastructure plays under $50"
        }
        style={{
          width: "100%",
          background: T.surface,
          border: `1px solid ${T.border}`,
          borderRadius: 10,
          padding: "12px 14px",
          color: T.textSub,
          fontSize: 13,
          resize: "none",
          height: 110,
          outline: "none",
          boxSizing: "border-box",
          lineHeight: 1.6,
          fontFamily: "inherit",
        }}
      />
      <button
        onClick={run}
        style={{
          width: "100%",
          marginTop: 10,
          background: loading ? T.dim : query.trim() ? T.green : "#1A1A1A",
          border: `2px solid ${loading ? T.muted : query.trim() ? T.green : "#333"}`,
          borderRadius: 10,
          padding: 14,
          color: query.trim() && !loading ? "#000" : T.muted,
          fontWeight: 900,
          fontSize: 14,
          cursor: query.trim() && !loading ? "pointer" : "default",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          fontFamily: "monospace",
          letterSpacing: 1,
        }}
      >
        {loading ? (
          <>
            <Spinner size={14} /> {status.toUpperCase()}
          </>
        ) : (
          "▶ RUN SCREEN"
        )}
      </button>

      {limit && !loading && (
        <div style={{ marginTop: 16 }}>
          <UpgradeNotice message={limit} />
        </div>
      )}

      {error && !loading && (
        <div style={{ marginTop: 16, color: T.red, fontSize: 13 }}>{error}</div>
      )}

      {results && results.length === 0 && (
        <div style={{ textAlign: "center", padding: 40, color: T.muted }}>
          No matches found. Try a different query.
        </div>
      )}

      {results && results.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ color: T.muted, fontSize: 11, marginBottom: 12 }}>{results.length} MATCHES FOUND</div>
          {results.map((r, i) => (
            <div
              key={i}
              onClick={() => router.push(`/predict/${r.ticker}`)}
              style={{
                background: T.card,
                borderRadius: 12,
                padding: 16,
                border: `1px solid ${T.border}`,
                borderLeft: `3px solid ${
                  r.signal === "BULLISH" ? T.green : r.signal === "BEARISH" ? T.red : T.muted
                }`,
                marginBottom: 10,
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: T.text, fontWeight: 900, fontSize: 16, fontFamily: "monospace" }}>
                    {r.ticker}
                  </span>
                  <Badge label={r.signal} />
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: T.text, fontWeight: 700, fontFamily: "monospace" }}>{r.price}</div>
                  <PriceChange
                    pct={typeof r.changePct === "number" ? r.changePct.toFixed(2) : r.changePct}
                    size="sm"
                  />
                </div>
              </div>
              <div style={{ color: T.textSub, fontSize: 12, marginBottom: 10 }}>{r.name}</div>
              <div style={{ color: T.text, fontSize: 13, lineHeight: 1.5, marginBottom: 10 }}>{r.reason}</div>
              <div style={{ display: "flex", gap: 16 }}>
                <div>
                  <div style={{ color: T.muted, fontSize: 10 }}>EXPECTED MOVE</div>
                  <div style={{ color: T.green, fontWeight: 800, fontSize: 13, fontFamily: "monospace" }}>
                    {r.expectedMove}
                  </div>
                </div>
                <div>
                  <div style={{ color: T.muted, fontSize: 10 }}>CATALYST</div>
                  <div style={{ color: T.text, fontWeight: 600, fontSize: 12 }}>{r.catalyst}</div>
                </div>
                <div>
                  <div style={{ color: T.muted, fontSize: 10 }}>CONFIDENCE</div>
                  <div style={{ color: T.amber, fontWeight: 800, fontSize: 13 }}>{r.confidence}%</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
