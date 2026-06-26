"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { Spinner } from "@/components/ui/Spinner";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router  = useRouter();
  const [email, setEmail]     = useState("");
  const [pass,  setPass]      = useState("");
  const [mode,  setMode]      = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [msg,     setMsg]     = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMsg("");
    const supabase = createClient();

    if (mode === "login") {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (err) setError(err.message);
      else router.push("/");
    } else {
      const { error: err } = await supabase.auth.signUp({ email, password: pass });
      if (err) setError(err.message);
      else setMsg("Check your email to confirm your account.");
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options:  { redirectTo: `${location.origin}/auth/callback` },
    });
  };

  const inputStyle = {
    width:        "100%",
    background:   "#0A0A0A",
    border:       `1px solid ${T.border}`,
    borderRadius: 8,
    padding:      "12px 14px",
    color:        T.text,
    fontSize:     14,
    outline:      "none",
    boxSizing:    "border-box" as const,
    fontFamily:   "inherit",
  };

  return (
    <div style={{ padding: "40px 24px" }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ color: T.green, fontSize: 32, fontFamily: "monospace", fontWeight: 900, marginBottom: 8 }}>
          PULSE
        </div>
        <div style={{ color: T.textSub, fontSize: 14 }}>
          {mode === "login" ? "Sign in to your account" : "Create a free account"}
        </div>
      </div>

      {/* Google OAuth */}
      <button
        onClick={handleGoogle}
        style={{
          width:          "100%",
          background:     "#0A0A0A",
          border:         `1px solid ${T.border}`,
          borderRadius:   10,
          padding:        "13px",
          color:          T.text,
          fontSize:       14,
          cursor:         "pointer",
          marginBottom:   16,
          display:        "flex",
          alignItems:     "center",
          justifyContent: "center",
          gap:            10,
          fontFamily:     "inherit",
        }}
      >
        <span style={{ fontSize: 18 }}>G</span>
        Continue with Google
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{ flex: 1, height: 1, background: T.dim }} />
        <span style={{ color: T.muted, fontSize: 12 }}>or</span>
        <div style={{ flex: 1, height: 1, background: T.dim }} />
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} style={inputStyle} required />
        <input type="password" placeholder="Password (min 8 chars)" value={pass} onChange={e => setPass(e.target.value)} style={inputStyle} required minLength={8} />

        {error && <div style={{ color: T.red,   fontSize: 13 }}>{error}</div>}
        {msg   && <div style={{ color: T.green, fontSize: 13 }}>{msg}</div>}

        <button
          type="submit"
          disabled={loading}
          style={{
            background:   loading ? T.dim : T.green,
            border:       "none",
            borderRadius: 10,
            padding:      "14px",
            color:        "#000",
            fontWeight:   900,
            fontSize:     15,
            cursor:       loading ? "default" : "pointer",
            display:      "flex",
            alignItems:   "center",
            justifyContent: "center",
            gap:          8,
            fontFamily:   "monospace",
          }}
        >
          {loading ? <Spinner size={14} /> : mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
        </button>
      </form>

      <div style={{ textAlign: "center", marginTop: 20 }}>
        <button
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          style={{ background: "none", border: "none", color: T.textSub, fontSize: 13, cursor: "pointer" }}
        >
          {mode === "login" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}
