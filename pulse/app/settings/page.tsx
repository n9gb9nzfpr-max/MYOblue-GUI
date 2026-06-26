"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { T }    from "@/lib/theme";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";

const TIERS = [
  {
    name:  "Free",
    price: "$0/mo",
    features: [
      "3 AI predictions per day",
      "Watchlist up to 5 tickers",
      "Basic screener (5/mo)",
    ],
    cta: null,
  },
  {
    name:  "Pro",
    price: "$19/mo",
    features: [
      "Unlimited AI predictions",
      "Unlimited watchlist",
      "Full screener access",
      "Real-time price streaming",
      "Price & signal alerts (email)",
      "Prediction history",
    ],
    cta: "Upgrade to Pro",
  },
];

function SettingsContent() {
  const searchParams = useSearchParams();
  const upgraded = searchParams.get("upgraded") === "true";
  const [upgrading, setUpgrading] = useState(false);

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const { url } = await res.json();
      if (url) window.location.href = url;
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <div style={{ padding: "20px 16px 90px" }}>
      <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, marginBottom: 8 }}>
        SETTINGS
      </div>
      <div style={{ color: T.text, fontSize: 20, fontWeight: 900, marginBottom: 20, fontFamily: "monospace" }}>
        ACCOUNT & PLAN
      </div>

      {upgraded && (
        <div style={{ marginBottom: 16, padding: 16, background: T.greenBg, borderRadius: 10, border: `1px solid ${T.green}40`, color: T.green, fontSize: 13 }}>
          ✓ You&apos;re now on PULSE Pro! All features unlocked.
        </div>
      )}

      {/* Subscription tiers */}
      {TIERS.map(tier => (
        <Card key={tier.name} style={{ marginBottom: 12, border: tier.name === "Pro" ? `1px solid ${T.green}40` : undefined }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <div style={{ color: T.text, fontSize: 18, fontWeight: 900, fontFamily: "monospace" }}>
                {tier.name === "Pro" && <span style={{ color: T.green }}>★ </span>}{tier.name}
              </div>
              <div style={{ color: tier.name === "Pro" ? T.green : T.muted, fontSize: 14, fontWeight: 700, marginTop: 2 }}>
                {tier.price}
              </div>
            </div>
            {tier.cta && (
              <button
                onClick={handleUpgrade}
                disabled={upgrading}
                style={{
                  background:   T.green,
                  border:       "none",
                  borderRadius: 8,
                  padding:      "10px 18px",
                  color:        "#000",
                  fontWeight:   900,
                  fontSize:     13,
                  cursor:       upgrading ? "default" : "pointer",
                  display:      "flex",
                  alignItems:   "center",
                  gap:          6,
                  fontFamily:   "monospace",
                }}
              >
                {upgrading ? <Spinner size={12} /> : tier.cta}
              </button>
            )}
          </div>
          {tier.features.map((f, i) => (
            <div
              key={i}
              style={{
                display:      "flex",
                gap:          10,
                padding:      "8px 0",
                borderBottom: `1px solid ${T.dim}`,
                alignItems:   "center",
              }}
            >
              <span style={{ color: tier.name === "Pro" ? T.green : T.muted, fontSize: 12 }}>✓</span>
              <span style={{ color: T.textSub, fontSize: 13 }}>{f}</span>
            </div>
          ))}
        </Card>
      ))}

      {/* Alert settings placeholder */}
      <Card style={{ marginTop: 12 }}>
        <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, marginBottom: 12 }}>
          PRICE ALERTS (PRO)
        </div>
        <div style={{ color: T.textSub, fontSize: 13, lineHeight: 1.6 }}>
          Set price alerts on any ticker and get notified by email when conditions are triggered.
          Upgrade to Pro to enable alerts.
        </div>
      </Card>

      {/* App version */}
      <div style={{ marginTop: 24, textAlign: "center", color: T.dim, fontSize: 11, fontFamily: "monospace" }}>
        PULSE v0.1.0 · Built with Claude & Polygon.io
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, color: "#444", textAlign: "center" }}>Loading…</div>}>
      <SettingsContent />
    </Suspense>
  );
}
