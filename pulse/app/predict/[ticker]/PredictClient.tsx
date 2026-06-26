"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { T } from "@/lib/theme";
import { Badge }          from "@/components/ui/Badge";
import { Card }           from "@/components/ui/Card";
import { ConfidenceBar }  from "@/components/ui/ConfidenceBar";
import { PriceChange }    from "@/components/ui/PriceChange";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Spinner }        from "@/components/ui/Spinner";
import { StatRow }        from "@/components/ui/StatRow";
import { extractJSON }    from "@/lib/utils";
import type { Analysis }  from "@/types";

const PriceChart = dynamic(
  () => import("@/components/charts/PriceChart").then(m => ({ default: m.PriceChart })),
  { ssr: false, loading: () => <div style={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}><Spinner size={20} /></div> },
);

type Props = { ticker: string };

export function PredictClient({ ticker }: Props) {
  const router      = useRouter();
  const inputRef    = useRef<HTMLInputElement>(null);
  const [input,     setInput]    = useState(ticker);
  const [context,   setContext]  = useState("");
  const [showCtx,   setShowCtx]  = useState(false);
  const [result,    setResult]   = useState<Analysis | null>(null);
  const [loading,   setLoading]  = useState(false);
  const [error,     setError]    = useState("");
  const [streamTxt, setStreamTxt] = useState("");

  const runAnalysis = async (t = ticker) => {
    const clean = t.trim().toUpperCase();
    if (!clean || loading) return;

    setLoading(true);
    setResult(null);
    setError("");
    setStreamTxt("");

    try {
      const res = await fetch("/api/analyze", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ ticker: clean, extraContext: context }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!res.body) throw new Error("No response body");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer    = "";
      let fullText  = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer      = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const msg = JSON.parse(line.slice(6));
            if (msg.t === "c") {
              fullText += msg.v;
              setStreamTxt(fullText);
            }
            if (msg.t === "d") {
              const parsed = extractJSON(fullText) as Analysis | null;
              if (parsed) {
                Object.assign(parsed, msg.payload ?? {});
                setResult(parsed);
              } else {
                setError("Could not parse AI response. Try again.");
              }
            }
            if (msg.t === "e") {
              setError(msg.v ?? "Analysis failed");
            }
          } catch { /* ignore parse errors */ }
        }
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ticker) void runAnalysis(ticker);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = () => {
    if (!input.trim() || loading) return;
    const clean = input.trim().toUpperCase();
    if (clean !== ticker) {
      router.push(`/predict/${clean}`);
    } else {
      void runAnalysis(clean);
    }
  };

  const sig    = result?.signal;
  const sigClr = sig === "BULLISH" ? T.green : sig === "BEARISH" ? T.red : T.muted;

  return (
    <div>
      {/* Sticky search bar */}
      <div
        style={{
          position:     "sticky",
          top:          56,
          zIndex:       5,
          background:   T.bg,
          padding:      "12px 16px",
          borderBottom: `1px solid ${T.dim}`,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === "Enter" && handleSubmit()}
            placeholder="Enter ticker… NVDA, MU, TSLA"
            style={{
              flex:          1,
              background:    T.surface,
              border:        `1px solid ${T.border}`,
              borderRadius:  9,
              padding:       "11px 14px",
              color:         T.text,
              fontSize:      15,
              fontWeight:    700,
              fontFamily:    "monospace",
              outline:       "none",
              letterSpacing: 1,
            }}
          />
          <button
            onClick={handleSubmit}
            disabled={loading || !input.trim()}
            style={{
              background:   loading ? T.dim : input.trim() ? T.green : "#1A1A1A",
              border:       `2px solid ${loading ? T.muted : input.trim() ? T.green : "#333"}`,
              borderRadius: 9,
              padding:      "0 20px",
              color:        input.trim() && !loading ? "#000" : T.muted,
              fontWeight:   900,
              fontSize:     15,
              cursor:       input.trim() && !loading ? "pointer" : "default",
              minWidth:     60,
              display:      "flex",
              alignItems:   "center",
              justifyContent: "center",
              transition:   "all 0.15s ease",
            }}
          >
            {loading ? <Spinner size={14} /> : "▶"}
          </button>
        </div>

        <button
          onClick={() => setShowCtx(!showCtx)}
          style={{
            background: "none",
            border:     "none",
            color:      T.muted,
            fontSize:   11,
            padding:    "6px 0 0",
            cursor:     "pointer",
          }}
        >
          {showCtx ? "− hide context" : "+ add context / news"}
        </button>

        {showCtx && (
          <textarea
            value={context}
            onChange={e => setContext(e.target.value)}
            placeholder="Paste news, earnings data, or notes to sharpen the AI prediction…"
            style={{
              width:        "100%",
              background:   T.surface,
              border:       `1px solid ${T.border}`,
              borderRadius: 8,
              padding:      "10px 12px",
              color:        T.textSub,
              fontSize:     12,
              resize:       "none",
              height:       72,
              outline:      "none",
              marginTop:    6,
              boxSizing:    "border-box",
              fontFamily:   "inherit",
            }}
          />
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "48px 20px", gap: 14 }}>
          <Spinner size={32} />
          <div style={{ color: T.green, fontSize: 13, fontFamily: "monospace" }}>
            SEARCHING LIVE MARKET DATA…
          </div>
          <div style={{ color: T.muted, fontSize: 11 }}>
            Polygon.io · News · Analyst Ratings · Options Flow
          </div>
          {streamTxt && (
            <div
              style={{
                marginTop:    16,
                width:        "100%",
                maxHeight:    160,
                overflowY:    "auto",
                background:   T.surface,
                borderRadius: 8,
                padding:      "12px 14px",
                color:        T.muted,
                fontSize:     11,
                fontFamily:   "monospace",
                lineHeight:   1.6,
                whiteSpace:   "pre-wrap",
                wordBreak:    "break-all",
              }}
            >
              {streamTxt}
            </div>
          )}
        </div>
      )}

      {error && !loading && (
        <div
          style={{
            margin:       16,
            padding:      16,
            background:   T.redBg,
            borderRadius: 10,
            border:       `1px solid ${T.red}40`,
            color:        T.red,
            fontSize:     13,
          }}
        >
          {error}
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div style={{ padding: "14px 16px 0" }} className="fade-up">

          {/* Chart */}
          <Card>
            <SectionLabel text="Price Chart · Powered by Polygon.io" />
            <PriceChart ticker={result.ticker} />
          </Card>

          {/* Hero price card */}
          <div
            style={{
              background:   T.card,
              borderRadius: 12,
              padding:      "18px",
              border:       `1px solid ${sigClr}40`,
              borderLeft:   `3px solid ${sigClr}`,
              marginBottom: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <div style={{ color: T.text, fontSize: 26, fontWeight: 900, fontFamily: "monospace", letterSpacing: -1 }}>
                  {result.ticker}
                </div>
                <div style={{ color: T.textSub, fontSize: 12, marginTop: 2 }}>{result.companyName}</div>
                <div style={{ color: T.muted,   fontSize: 11 }}>{result.sector}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                {result.livePrice && (
                  <div style={{ color: T.text, fontSize: 24, fontWeight: 900, fontFamily: "monospace" }}>
                    ${result.livePrice}
                  </div>
                )}
                {result.liveChangePct && (
                  <PriceChange pct={result.liveChangePct} abs={result.liveChange} size="md" />
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <Badge label={result.signal} />
              {result.analystConsensus?.rating && (
                <Badge label={result.analystConsensus.rating} />
              )}
            </div>

            <div
              style={{
                color:        T.text,
                fontSize:     13,
                lineHeight:   1.65,
                marginBottom: 14,
                borderLeft:   `2px solid ${sigClr}`,
                paddingLeft:  10,
              }}
            >
              {result.summary}
            </div>

            <ConfidenceBar value={result.confidence} />
          </div>

          {/* Price targets */}
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            {[
              { label: "AI Price Target", value: result.priceTarget },
              { label: "Expected Move",   value: result.expectedMove },
            ].map(({ label, value }) => (
              <div
                key={label}
                style={{
                  flex:         1,
                  background:   T.card,
                  border:       `1px solid ${T.border}`,
                  borderRadius: 10,
                  padding:      "14px 12px",
                }}
              >
                <div style={{ color: T.muted, fontSize: 10, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>
                  {label}
                </div>
                <div style={{ color: sigClr, fontSize: 18, fontWeight: 800, fontFamily: "monospace" }}>
                  {value || "—"}
                </div>
                <div style={{ color: T.textSub, fontSize: 11, marginTop: 3 }}>{result.timeframe}</div>
              </div>
            ))}
          </div>

          {/* Live stats */}
          <Card>
            <SectionLabel text="Live Market Data · Polygon.io" />
            <StatRow label="Market Cap"  value={result.liveMktCap  ?? result.keyStats?.marketCap} />
            <StatRow label="Volume"      value={result.liveVolume  ?? result.keyStats?.volume}    />
            <StatRow label="52W High"    value={result.keyStats?.high52w} />
            <StatRow label="52W Low"     value={result.keyStats?.low52w}  />
          </Card>

          {/* Technicals */}
          <Card>
            <SectionLabel text="Technicals" />
            {[
              { label: "Trend",         value: result.technicals?.trend,       pos: ["UPTREND"],  neg: ["DOWNTREND"] },
              { label: "Momentum",      value: result.technicals?.momentum,    pos: ["STRONG"],   neg: ["WEAK"]      },
              { label: "Volatility",    value: result.technicals?.volatility,  pos: ["LOW"],      neg: ["HIGH"]      },
              { label: "IV Percentile", value: `${result.technicals?.ivPercentile ?? "—"}%`, pos: [], neg: [] },
            ].map(({ label, value, pos, neg }) => (
              <StatRow
                key={label}
                label={label}
                value={value}
                valueColor={(pos as string[]).includes(value as string) ? T.green : (neg as string[]).includes(value as string) ? T.red : T.yellow}
              />
            ))}
          </Card>

          {/* Analyst consensus */}
          {result.analystConsensus && (
            <Card>
              <SectionLabel text="Analyst Consensus" />
              <StatRow
                label="Rating"
                value={result.analystConsensus.rating}
                valueColor={result.analystConsensus.rating === "BUY" ? T.green : result.analystConsensus.rating === "SELL" ? T.red : T.muted}
              />
              <StatRow label="Avg Target" value={result.analystConsensus.avgTarget}   valueColor={T.green} />
              <StatRow label="# Analysts" value={result.analystConsensus.numAnalysts} />
            </Card>
          )}

          {/* Earnings setup */}
          {result.earningsSetup?.daysToEarnings !== null && result.earningsSetup && (
            <Card>
              <SectionLabel text="Earnings Setup" />
              <StatRow label="Next Earnings"  value={result.earningsSetup.nextEarningsDate}     valueColor={T.yellow} />
              <StatRow label="Days Away"       value={result.earningsSetup.daysToEarnings != null ? `${result.earningsSetup.daysToEarnings}d` : null} />
              <StatRow label="Expected Move"   value={result.earningsSetup.expectedEarningsMove} valueColor={T.yellow} />
              <StatRow label="Historical Avg"  value={result.earningsSetup.historicalAvgMove} />
              <StatRow
                label="Setup Quality"
                value={result.earningsSetup.setup}
                valueColor={result.earningsSetup.setup === "FAVORABLE" ? T.green : result.earningsSetup.setup === "UNFAVORABLE" ? T.red : T.yellow}
              />
            </Card>
          )}

          {/* Sector momentum */}
          <Card>
            <SectionLabel text="Sector Momentum" />
            <StatRow label="Score" value={`${result.sectorMomentum?.score ?? "—"}/10`} valueColor={T.green} />
            <StatRow
              label="vs SPY"
              value={result.sectorMomentum?.vsSpY}
              valueColor={result.sectorMomentum?.vsSpY === "OUTPERFORMING" ? T.green : result.sectorMomentum?.vsSpY === "UNDERPERFORMING" ? T.red : T.muted}
            />
            <StatRow
              label="Institutional Flow"
              value={result.sectorMomentum?.institutionalFlow}
              valueColor={result.sectorMomentum?.institutionalFlow === "ACCUMULATING" ? T.green : result.sectorMomentum?.institutionalFlow === "DISTRIBUTING" ? T.red : T.muted}
            />
          </Card>

          {/* Catalysts */}
          <Card>
            <SectionLabel text="Catalysts" />
            {result.catalysts?.map((c, i) => (
              <div
                key={i}
                style={{
                  display:      "flex",
                  gap:          10,
                  paddingBottom: 10,
                  marginBottom: 10,
                  borderBottom: i < result.catalysts.length - 1 ? `1px solid ${T.dim}` : "none",
                }}
              >
                <span style={{ color: T.green, fontSize: 10, marginTop: 2, flexShrink: 0 }}>▶</span>
                <span style={{ color: T.text, fontSize: 13, lineHeight: 1.5 }}>{c}</span>
              </div>
            ))}
          </Card>

          {/* Risks */}
          <Card>
            <SectionLabel text="Bear Case / Risks" />
            {result.risks?.map((r, i) => (
              <div
                key={i}
                style={{
                  display:      "flex",
                  gap:          10,
                  paddingBottom: 10,
                  marginBottom: 10,
                  borderBottom: i < result.risks.length - 1 ? `1px solid ${T.dim}` : "none",
                }}
              >
                <span style={{ color: T.red, fontSize: 10, marginTop: 2, flexShrink: 0 }}>▼</span>
                <span style={{ color: T.text, fontSize: 13, lineHeight: 1.5 }}>{r}</span>
              </div>
            ))}
          </Card>

          {/* News sentiment */}
          {result.newsHeadlines?.length > 0 && (
            <div>
              <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>
                News Sentiment
              </div>
              {result.newsHeadlines.map((n, i) => {
                const sc = n.sentiment === "POSITIVE" ? T.green : n.sentiment === "NEGATIVE" ? T.red : T.muted;
                return (
                  <div
                    key={i}
                    style={{
                      background:   T.card,
                      borderRadius: 10,
                      padding:      "12px 14px",
                      border:       `1px solid ${T.border}`,
                      borderLeft:   `3px solid ${sc}`,
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ color: T.muted, fontSize: 10 }}>{n.source} · {n.hoursAgo}h ago</span>
                      <span style={{ color: sc, fontSize: 10, fontWeight: 700 }}>{n.sentiment}</span>
                    </div>
                    <div style={{ color: T.text, fontSize: 13, lineHeight: 1.5 }}>{n.headline}</div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ height: 20 }} />
        </div>
      )}

      {/* Empty state */}
      {!loading && !result && !error && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "64px 20px", gap: 10 }}>
          <div style={{ color: T.green, fontSize: 36, fontFamily: "monospace" }}>{">"}_</div>
          <div style={{ color: T.muted, fontSize: 14, fontFamily: "monospace" }}>
            Enter a ticker to analyze
          </div>
          <div style={{ color: T.dim, fontSize: 12 }}>NVDA · MU · AAPL · AMD · TSLA</div>
        </div>
      )}
    </div>
  );
}
