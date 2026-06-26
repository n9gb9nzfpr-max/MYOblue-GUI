"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { T } from "@/lib/theme";
import { BRAND } from "@/lib/brand";
import { getBrowserSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { NeedsConfig } from "./Portfolio";

export function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/settings";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!supabaseConfigured) return <NeedsConfig feature="Accounts" />;

  const sb = getBrowserSupabase()!;

  const emailAuth = async () => {
    setBusy(true);
    setMsg("");
    const fn =
      mode === "signin"
        ? sb.auth.signInWithPassword({ email, password })
        : sb.auth.signUp({ email, password });
    const { error } = await fn;
    if (error) {
      setMsg(error.message);
      setBusy(false);
      return;
    }
    if (mode === "signup") {
      setMsg("Check your email to confirm your account, then sign in.");
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  };

  const google = async () => {
    setBusy(true);
    await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${next}` },
    });
  };

  const input: React.CSSProperties = {
    width: "100%",
    background: T.surface,
    border: `1px solid ${T.border}`,
    borderRadius: 9,
    padding: "12px 14px",
    color: T.text,
    fontSize: 14,
    outline: "none",
    marginBottom: 10,
    boxSizing: "border-box",
  };

  return (
    <div style={{ padding: "40px 20px 90px", maxWidth: 360, margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 11,
            background: T.green,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 24,
            fontWeight: 900,
            color: "#000",
            fontFamily: "monospace",
          }}
        >
          {BRAND.logoLetter}
        </div>
        <div style={{ color: T.text, fontSize: 22, fontWeight: 900, fontFamily: "monospace", marginTop: 12 }}>
          {BRAND.name}
        </div>
        <div style={{ color: T.textSub, fontSize: 13, marginTop: 4 }}>
          {mode === "signin" ? "Welcome back" : "Create your account"}
        </div>
      </div>

      <button
        onClick={google}
        disabled={busy}
        style={{
          width: "100%",
          background: T.card,
          border: `1px solid ${T.borderHi}`,
          borderRadius: 9,
          padding: "12px",
          color: T.text,
          fontWeight: 700,
          fontSize: 14,
          cursor: "pointer",
          marginBottom: 16,
        }}
      >
        Continue with Google
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0 16px" }}>
        <div style={{ flex: 1, height: 1, background: T.border }} />
        <span style={{ color: T.muted, fontSize: 11 }}>or email</span>
        <div style={{ flex: 1, height: 1, background: T.border }} />
      </div>

      <input style={input} type="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input style={input} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />

      <button
        onClick={emailAuth}
        disabled={busy || !email || !password}
        style={{
          width: "100%",
          background: T.green,
          color: "#000",
          border: "none",
          borderRadius: 9,
          padding: "13px",
          fontWeight: 900,
          fontSize: 14,
          fontFamily: "monospace",
          cursor: busy ? "default" : "pointer",
        }}
      >
        {busy ? "…" : mode === "signin" ? "Sign in" : "Create account"}
      </button>

      {msg && <div style={{ color: T.amber, fontSize: 12, marginTop: 12, textAlign: "center" }}>{msg}</div>}

      <button
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        style={{ background: "none", border: "none", color: T.muted, fontSize: 12, marginTop: 16, cursor: "pointer", width: "100%" }}
      >
        {mode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"}
      </button>
    </div>
  );
}
