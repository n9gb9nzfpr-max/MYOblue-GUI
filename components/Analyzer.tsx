"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { streamAnalyze } from "@/lib/client-api";
import type { Analysis } from "@/lib/types";
import { Spinner } from "./ui";
import { PriceChart } from "./PriceChart";
import { AnalysisView } from "./AnalysisView";
import { UpgradeNotice } from "./Upgrade";

export function Analyzer({ initialTicker = "" }: { initialTicker?: string }) {
  const router = useRouter();
  const [ticker, setTicker] = useState(initialTicker.toUpperCase());
  const [context, setContext] = useState("");
  const [showCtx, setShowCtx] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const ranFor = useRef<string>("");

  const run = async (t: string = ticker) => {
    const clean = t.trim().toUpperCase();
    if (!clean || loading) return;
    setLoading(true);
    setResult(null);
    setError("");
    setLimit("");
    setStatus("Starting analysis…");
    try {
      await streamAnalyze(clean, context, (e) => {
        if (e.type === "status") setStatus(e.message);
        else if (e.type === "result" && e.analysis) setResult(e.analysis);
        else if (e.type === "limit") setLimit(e.message);
        else if (e.type === "error") setError(e.message);
      });
    } catch {
      setError("Analysis failed. Check the ticker and try again.");
    }
    setLoading(false);
  };

  // Auto-run when navigated to /predict/[ticker].
  useEffect(() => {
    const clean = initialTicker.trim().toUpperCase();
    if (clean && ranFor.current !== clean) {
      ranFor.current = clean;
      setTicker(clean);
      run(clean);
    } else if (!clean) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTicker]);

  const submit = () => {
    const clean = ticker.trim().toUpperCase();
    if (!clean) return;
    // Reflect the ticker in the URL so the analysis is shareable / bookmarkable.
    if (initialTicker.toUpperCase() !== clean) router.push(`/predict/${clean}`);
    else run(clean);
  };

  return (
    <div style={{ padding: "0 0 90px" }}>
      {/* Search bar */}
      <div
        style={{
          position: "sticky",
          top: 56,
          zIndex: 5,
          background: T.bg,
          padding: "12px 16px",
          borderBottom: `1px solid ${T.dim}`,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <input
            ref={inputRef}
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Enter ticker... NVDA, MU, TSLA"
            style={{
              flex: 1,
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 9,
              padding: "11px 14px",
              color: T.text,
              fontSize: 15,
              fontWeight: 700,
              fontFamily: "monospace",
              outline: "none",
              letterSpacing: 1,
            }}
          />
          <button
            onClick={submit}
            style={{
              background: loading ? T.dim : ticker.trim() ? T.green : "#1A1A1A",
              border: `2px solid ${loading ? T.muted : ticker.trim() ? T.green : "#333"}`,
              borderRadius: 9,
              padding: "0 20px",
              color: ticker.trim() && !loading ? "#000" : T.muted,
              fontWeight: 900,
              fontSize: 15,
              cursor: ticker.trim() && !loading ? "pointer" : "default",
              minWidth: 60,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {loading ? <Spinner size={14} /> : "▶"}
          </button>
        </div>
        <button
          onClick={() => setShowCtx(!showCtx)}
          style={{ background: "none", border: "none", color: T.muted, fontSize: 11, padding: "6px 0 0", cursor: "pointer" }}
        >
          {showCtx ? "− hide context" : "+ add context / news"}
        </button>
        {showCtx && (
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Paste any news, earnings data, or notes to sharpen the AI prediction..."
            style={{
              width: "100%",
              background: T.surface,
              border: `1px solid ${T.border}`,
              borderRadius: 8,
              padding: "10px 12px",
              color: T.textSub,
              fontSize: 12,
              resize: "none",
              height: 72,
              outline: "none",
              marginTop: 6,
              boxSizing: "border-box",
              fontFamily: "inherit",
            }}
          />
        )}
      </div>

      <div style={{ padding: "14px 16px 0" }}>
        {/* Chart appears as soon as a ticker is chosen */}
        {ranFor.current && <PriceChart ticker={ranFor.current} />}

        {loading && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "48px 20px", gap: 14 }}>
            <Spinner size={32} />
            <div style={{ color: T.green, fontSize: 13, fontFamily: "monospace", textAlign: "center" }}>
              {status.toUpperCase()}
            </div>
            <div style={{ color: T.muted, fontSize: 11 }}>Polygon · News · Analyst Ratings · Options Flow</div>
          </div>
        )}

        {limit && !loading && <UpgradeNotice message={limit} />}

        {error && !loading && (
          <div
            style={{
              margin: "8px 0",
              padding: 16,
              background: T.redBg,
              borderRadius: 10,
              border: `1px solid ${T.red}40`,
              color: T.red,
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {result && !loading && <AnalysisView result={result} />}

        {!loading && !result && !error && !limit && !ranFor.current && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "64px 20px", gap: 10 }}>
            <div style={{ color: T.green, fontSize: 36, fontFamily: "monospace" }}>{">"}_</div>
            <div style={{ color: T.muted, fontSize: 14, fontFamily: "monospace" }}>Enter a ticker to analyze</div>
            <div style={{ color: T.dim, fontSize: 12 }}>NVDA · MU · AAPL · AMD · TSLA</div>
          </div>
        )}
      </div>
    </div>
  );
}
