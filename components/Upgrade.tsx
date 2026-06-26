"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { PLANS } from "@/lib/config";

// Inline paywall notice shown when a free user hits a gated feature/limit.
export function UpgradeNotice({ message }: { message: string }) {
  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.amber}40`,
        borderLeft: `3px solid ${T.amber}`,
        borderRadius: 10,
        padding: 16,
        marginBottom: 10,
      }}
    >
      <div style={{ color: T.amber, fontSize: 11, fontWeight: 800, letterSpacing: 1.5, marginBottom: 6 }}>
        PRO FEATURE
      </div>
      <div style={{ color: T.text, fontSize: 13, lineHeight: 1.5, marginBottom: 12 }}>{message}</div>
      <UpgradeButton />
    </div>
  );
}

export function UpgradeButton({ block = false }: { block?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const upgrade = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else if (res.status === 401) {
        router.push("/login?next=/settings");
      } else {
        alert(data.message || "Billing is not configured yet.");
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={upgrade}
      disabled={loading}
      style={{
        display: block ? "block" : "inline-block",
        width: block ? "100%" : "auto",
        background: T.green,
        color: "#000",
        border: "none",
        borderRadius: 8,
        padding: "11px 18px",
        fontWeight: 900,
        fontSize: 13,
        fontFamily: "monospace",
        letterSpacing: 0.5,
        cursor: loading ? "default" : "pointer",
      }}
    >
      {loading ? "…" : `Upgrade to Pro · $${PLANS.pro.price}/mo`}
    </button>
  );
}
