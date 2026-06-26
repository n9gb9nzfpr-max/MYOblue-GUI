"use client";
import { T } from "@/lib/theme";
import { Card } from "@/components/ui/Card";

export default function PortfolioPage() {
  return (
    <div style={{ padding: "20px 16px 90px" }}>
      <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, marginBottom: 8 }}>
        PORTFOLIO
      </div>
      <div style={{ color: T.text, fontSize: 20, fontWeight: 900, marginBottom: 4, fontFamily: "monospace" }}>
        P&L TRACKER
      </div>
      <div style={{ color: T.textSub, fontSize: 13, marginBottom: 24, lineHeight: 1.5 }}>
        Track your positions and AI signal accuracy over time.
      </div>

      <Card>
        <div style={{ textAlign: "center", padding: "32px 0" }}>
          <div style={{ color: T.green, fontSize: 32, marginBottom: 12 }}>◫</div>
          <div style={{ color: T.text, fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
            Portfolio Tracking Coming Soon
          </div>
          <div style={{ color: T.textSub, fontSize: 13, lineHeight: 1.6 }}>
            Log positions, track P&L, and measure how accurate PULSE AI predictions are for your trades.
          </div>
        </div>
      </Card>

      <Card style={{ marginTop: 10 }}>
        <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, marginBottom: 12 }}>
          PLANNED FEATURES
        </div>
        {[
          "Position entry / exit logging",
          "Realized and unrealized P&L",
          "AI prediction accuracy score",
          "Win rate by signal type",
          "Portfolio heatmap",
        ].map((f, i) => (
          <div
            key={i}
            style={{
              display:      "flex",
              gap:          10,
              padding:      "10px 0",
              borderBottom: `1px solid ${T.dim}`,
              alignItems:   "center",
            }}
          >
            <span style={{ color: T.dim, fontSize: 12 }}>○</span>
            <span style={{ color: T.textSub, fontSize: 13 }}>{f}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
