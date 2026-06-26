"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { PLANS } from "@/lib/config";
import { useAuth } from "@/lib/useAuth";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Card, SectionLabel, Badge, Spinner } from "./ui";
import { UpgradeButton } from "./Upgrade";
import { NeedsAuth, NeedsConfig } from "./Portfolio";
import type { Alert } from "@/lib/types";

export function Settings() {
  const router = useRouter();
  const { user, loading, configured } = useAuth();
  const [status, setStatus] = useState<string>("free");
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [newTicker, setNewTicker] = useState("");
  const [alertForm, setAlertForm] = useState({ ticker: "", type: "price_above", threshold: "" });
  const [notice, setNotice] = useState("");

  const isPro = status === "pro" || status === "trialing";

  const load = async () => {
    const sb = getBrowserSupabase();
    if (sb && user) {
      const { data } = await sb.from("profiles").select("subscription_status").eq("id", user.id).single();
      if (data?.subscription_status) setStatus(data.subscription_status);
    }
    const [w, a] = await Promise.all([fetch("/api/watchlist"), fetch("/api/alerts")]);
    setWatchlist((await w.json()).tickers || []);
    setAlerts((await a.json()).alerts || []);
  };

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const signOut = async () => {
    await getBrowserSupabase()?.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const manageBilling = async () => {
    const res = await fetch("/api/stripe/portal", { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    else setNotice(data.message || "Billing portal unavailable.");
  };

  const addTicker = async () => {
    const t = newTicker.trim().toUpperCase();
    if (!t) return;
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker: t }),
    });
    if (res.status === 402) {
      const d = await res.json();
      setNotice(d.message);
    } else {
      setNewTicker("");
      setNotice("");
      load();
    }
  };

  const removeTicker = async (t: string) => {
    await fetch(`/api/watchlist?ticker=${t}`, { method: "DELETE" });
    load();
  };

  const addAlert = async () => {
    const ticker = alertForm.ticker.trim().toUpperCase();
    if (!ticker) return;
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticker,
        type: alertForm.type,
        threshold: alertForm.type === "signal_change" ? null : Number(alertForm.threshold),
      }),
    });
    if (res.status === 402) {
      setNotice((await res.json()).message);
    } else {
      setAlertForm({ ticker: "", type: "price_above", threshold: "" });
      setNotice("");
      load();
    }
  };

  const removeAlert = async (id: string) => {
    await fetch(`/api/alerts?id=${id}`, { method: "DELETE" });
    load();
  };

  if (!configured) return <NeedsConfig feature="Account & settings" />;
  if (loading)
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 64 }}>
        <Spinner size={28} />
      </div>
    );
  if (!user) return <NeedsAuth feature="manage your subscription, watchlist and alerts" />;

  const inputStyle: React.CSSProperties = {
    background: T.surface,
    border: `1px solid ${T.border}`,
    borderRadius: 8,
    padding: "10px",
    color: T.text,
    fontSize: 13,
    outline: "none",
    fontFamily: "monospace",
    minWidth: 0,
  };

  return (
    <div style={{ padding: "16px 16px 90px" }}>
      <div style={{ color: T.muted, fontSize: 10, fontWeight: 800, letterSpacing: 2, marginBottom: 8 }}>ACCOUNT</div>

      {/* Plan */}
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <div style={{ color: T.text, fontSize: 14, fontWeight: 700 }}>{user.email}</div>
            <div style={{ marginTop: 6 }}>
              <Badge label={isPro ? "PRO" : "FREE"} color={isPro ? T.green : T.muted} />
            </div>
          </div>
        </div>
        {isPro ? (
          <button
            onClick={manageBilling}
            style={{
              width: "100%",
              background: T.card,
              border: `1px solid ${T.borderHi}`,
              color: T.text,
              borderRadius: 8,
              padding: "11px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Manage billing
          </button>
        ) : (
          <>
            <div style={{ color: T.textSub, fontSize: 12, lineHeight: 1.6, marginBottom: 10 }}>
              Free: {PLANS.free.predictionsPerDay} predictions/day · {PLANS.free.watchlistLimit} tickers. Go Pro for
              unlimited predictions, the screener, real-time streaming, history and alerts.
            </div>
            <UpgradeButton block />
          </>
        )}
      </Card>

      {notice && (
        <div style={{ color: T.amber, fontSize: 12, padding: "0 4px 10px" }}>{notice}</div>
      )}

      {/* Watchlist */}
      <Card>
        <SectionLabel text="Watchlist" />
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <input
            value={newTicker}
            onChange={(e) => setNewTicker(e.target.value.toUpperCase())}
            placeholder="Add ticker"
            style={{ ...inputStyle, flex: 1 }}
          />
          <button onClick={addTicker} style={{ background: T.green, color: "#000", border: "none", borderRadius: 8, padding: "0 16px", fontWeight: 900, cursor: "pointer" }}>
            +
          </button>
        </div>
        {watchlist.map((t) => (
          <div key={t} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${T.dim}` }}>
            <span style={{ color: T.text, fontFamily: "monospace", fontWeight: 700 }}>{t}</span>
            <button onClick={() => removeTicker(t)} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer" }}>
              remove
            </button>
          </div>
        ))}
      </Card>

      {/* Alerts */}
      <Card>
        <SectionLabel text="Alerts" />
        {!isPro && (
          <div style={{ color: T.amber, fontSize: 12, marginBottom: 10 }}>
            Alerts are a Pro feature. Upgrade to get email alerts on price & signal changes.
          </div>
        )}
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <input
            value={alertForm.ticker}
            onChange={(e) => setAlertForm({ ...alertForm, ticker: e.target.value.toUpperCase() })}
            placeholder="TICKER"
            style={{ ...inputStyle, flex: 1 }}
          />
          <select
            value={alertForm.type}
            onChange={(e) => setAlertForm({ ...alertForm, type: e.target.value })}
            style={{ ...inputStyle, flex: 1.3 }}
          >
            <option value="price_above">Price above</option>
            <option value="price_below">Price below</option>
            <option value="signal_change">Signal change</option>
          </select>
          {alertForm.type !== "signal_change" && (
            <input
              value={alertForm.threshold}
              onChange={(e) => setAlertForm({ ...alertForm, threshold: e.target.value })}
              placeholder="$"
              style={{ ...inputStyle, width: 64 }}
            />
          )}
          <button onClick={addAlert} style={{ background: T.green, color: "#000", border: "none", borderRadius: 8, padding: "0 14px", fontWeight: 900, cursor: "pointer" }}>
            +
          </button>
        </div>
        {alerts.map((a) => (
          <div key={a.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${T.dim}` }}>
            <div style={{ color: T.text, fontSize: 13 }}>
              <span style={{ fontFamily: "monospace", fontWeight: 700 }}>{a.ticker}</span>{" "}
              <span style={{ color: T.textSub }}>
                {a.type.replace("_", " ")} {a.threshold != null ? `$${a.threshold}` : ""}
              </span>
              {!a.active && <span style={{ color: T.green, fontSize: 10, marginLeft: 6 }}>✓ triggered</span>}
            </div>
            <button onClick={() => removeAlert(a.id)} style={{ background: "none", border: "none", color: T.muted, cursor: "pointer" }}>
              ×
            </button>
          </div>
        ))}
      </Card>

      <button
        onClick={signOut}
        style={{
          width: "100%",
          background: "none",
          border: `1px solid ${T.border}`,
          color: T.textSub,
          borderRadius: 9,
          padding: "12px",
          fontWeight: 700,
          cursor: "pointer",
          marginTop: 4,
        }}
      >
        Sign out
      </button>
    </div>
  );
}
