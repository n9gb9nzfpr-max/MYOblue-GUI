"use client";

import { T } from "@/lib/theme";
import type { Analysis } from "@/lib/types";
import { Badge, PriceChange, ConfidenceBar, StatRow, Card, SectionLabel } from "./ui";

export function AnalysisView({ result }: { result: Analysis }) {
  const sig = result.signal;
  const sigClr = sig === "BULLISH" ? T.green : sig === "BEARISH" ? T.red : T.muted;

  return (
    <div>
      {/* Hero */}
      <div
        style={{
          background: T.card,
          borderRadius: 12,
          padding: 18,
          border: `1px solid ${sigClr}40`,
          borderLeft: `3px solid ${sigClr}`,
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
          <div>
            <div style={{ color: T.text, fontSize: 26, fontWeight: 900, fontFamily: "monospace", letterSpacing: -1 }}>
              {result.ticker}
            </div>
            <div style={{ color: T.textSub, fontSize: 12, marginTop: 2 }}>{result.companyName}</div>
            <div style={{ color: T.muted, fontSize: 11 }}>{result.sector}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: T.text, fontSize: 24, fontWeight: 900, fontFamily: "monospace" }}>
              {result.livePrice ? `$${result.livePrice}` : "—"}
            </div>
            {result.liveChangePct && (
              <PriceChange pct={result.liveChangePct} abs={result.liveChange} size="md" />
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <Badge label={result.signal} />
          {result.analystConsensus?.rating && (
            <Badge
              label={result.analystConsensus.rating}
              color={
                result.analystConsensus.rating === "BUY"
                  ? T.green
                  : result.analystConsensus.rating === "SELL"
                  ? T.red
                  : T.muted
              }
            />
          )}
        </div>
        <div
          style={{
            color: T.text,
            fontSize: 13,
            lineHeight: 1.65,
            marginBottom: 14,
            borderLeft: `2px solid ${sigClr}`,
            paddingLeft: 10,
          }}
        >
          {result.summary}
        </div>
        <ConfidenceBar value={result.confidence} />
      </div>

      {/* Targets */}
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {[
          { label: "AI Price Target", value: result.priceTarget },
          { label: "Expected Move", value: result.expectedMove },
        ].map(({ label, value }) => (
          <div
            key={label}
            style={{ flex: 1, background: T.card, border: `1px solid ${T.border}`, borderRadius: 10, padding: "14px 12px" }}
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
        <SectionLabel text="Live Market Data" />
        <StatRow label="Market Cap" value={result.liveMktCap || result.keyStats?.marketCap} />
        <StatRow label="Volume" value={result.liveVolume || result.keyStats?.volume} />
        <StatRow label="52W High" value={result.keyStats?.high52w} />
        <StatRow label="52W Low" value={result.keyStats?.low52w} />
      </Card>

      {/* Technicals */}
      <Card>
        <SectionLabel text="Technicals" />
        {([
          { label: "Trend", value: result.technicals?.trend, pos: ["UPTREND"], neg: ["DOWNTREND"] },
          { label: "Momentum", value: result.technicals?.momentum, pos: ["STRONG"], neg: ["WEAK"] },
          { label: "Volatility", value: result.technicals?.volatility, pos: ["LOW"], neg: ["HIGH"] },
          { label: "IV Percentile", value: `${result.technicals?.ivPercentile ?? "—"}%`, pos: [], neg: [] },
        ] as { label: string; value?: string; pos: string[]; neg: string[] }[]).map(({ label, value, pos, neg }) => (
          <StatRow
            key={label}
            label={label}
            value={value}
            valueColor={
              pos.includes(value as string) ? T.green : neg.includes(value as string) ? T.red : T.amber
            }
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
            valueColor={
              result.analystConsensus.rating === "BUY"
                ? T.green
                : result.analystConsensus.rating === "SELL"
                ? T.red
                : T.muted
            }
          />
          <StatRow label="Avg Target" value={result.analystConsensus.avgTarget} valueColor={T.green} />
          <StatRow label="# Analysts" value={result.analystConsensus.numAnalysts} />
        </Card>
      )}

      {/* Earnings */}
      {result.earningsSetup && result.earningsSetup.daysToEarnings !== null && (
        <Card>
          <SectionLabel text="Earnings Setup" />
          <StatRow label="Next Earnings" value={result.earningsSetup?.nextEarningsDate} valueColor={T.amber} />
          <StatRow
            label="Days Away"
            value={
              result.earningsSetup?.daysToEarnings != null
                ? `${result.earningsSetup.daysToEarnings}d`
                : null
            }
          />
          <StatRow label="Expected Move" value={result.earningsSetup?.expectedEarningsMove} valueColor={T.amber} />
          <StatRow label="Historical Avg" value={result.earningsSetup?.historicalAvgMove} />
          <StatRow
            label="Setup Quality"
            value={result.earningsSetup?.setup}
            valueColor={
              result.earningsSetup?.setup === "FAVORABLE"
                ? T.green
                : result.earningsSetup?.setup === "UNFAVORABLE"
                ? T.red
                : T.amber
            }
          />
        </Card>
      )}

      {/* Sector momentum */}
      {result.sectorMomentum && (
        <Card>
          <SectionLabel text="Sector Momentum" />
          <StatRow label="Score" value={`${result.sectorMomentum?.score ?? "—"}/10`} valueColor={T.green} />
          <StatRow
            label="vs SPY"
            value={result.sectorMomentum?.vsSpY}
            valueColor={
              result.sectorMomentum?.vsSpY === "OUTPERFORMING"
                ? T.green
                : result.sectorMomentum?.vsSpY === "UNDERPERFORMING"
                ? T.red
                : T.muted
            }
          />
          <StatRow
            label="Institutional Flow"
            value={result.sectorMomentum?.institutionalFlow}
            valueColor={
              result.sectorMomentum?.institutionalFlow === "ACCUMULATING"
                ? T.green
                : result.sectorMomentum?.institutionalFlow === "DISTRIBUTING"
                ? T.red
                : T.muted
            }
          />
        </Card>
      )}

      {/* Catalysts */}
      {result.catalysts && result.catalysts.length > 0 && (
        <Card>
          <SectionLabel text="Catalysts" />
          {result.catalysts.map((c, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 10,
                paddingBottom: 10,
                marginBottom: 10,
                borderBottom: i < result.catalysts!.length - 1 ? `1px solid ${T.dim}` : "none",
              }}
            >
              <span style={{ color: T.green, fontSize: 10, marginTop: 2, flexShrink: 0 }}>▶</span>
              <span style={{ color: T.text, fontSize: 13, lineHeight: 1.5 }}>{c}</span>
            </div>
          ))}
        </Card>
      )}

      {/* Risks */}
      {result.risks && result.risks.length > 0 && (
        <Card>
          <SectionLabel text="Bear Case / Risks" />
          {result.risks.map((r, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 10,
                paddingBottom: 10,
                marginBottom: 10,
                borderBottom: i < result.risks!.length - 1 ? `1px solid ${T.dim}` : "none",
              }}
            >
              <span style={{ color: T.red, fontSize: 10, marginTop: 2, flexShrink: 0 }}>▼</span>
              <span style={{ color: T.text, fontSize: 13, lineHeight: 1.5 }}>{r}</span>
            </div>
          ))}
        </Card>
      )}

      {/* News */}
      {result.newsHeadlines && result.newsHeadlines.length > 0 && (
        <div>
          <div
            style={{
              color: T.muted,
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 2,
              textTransform: "uppercase",
              marginBottom: 10,
            }}
          >
            News Sentiment
          </div>
          {result.newsHeadlines.map((n, i) => {
            const sc = n.sentiment === "POSITIVE" ? T.green : n.sentiment === "NEGATIVE" ? T.red : T.muted;
            return (
              <div
                key={i}
                style={{
                  background: T.card,
                  borderRadius: 10,
                  padding: "12px 14px",
                  border: `1px solid ${T.border}`,
                  borderLeft: `3px solid ${sc}`,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ color: T.muted, fontSize: 10 }}>
                    {n.source} · {n.hoursAgo}h ago
                  </span>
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
  );
}
