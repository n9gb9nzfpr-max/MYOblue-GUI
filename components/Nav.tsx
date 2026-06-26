"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { BRAND } from "@/lib/brand";
import { useAuth } from "@/lib/useAuth";

const TABS = [
  { id: "home", icon: "⌂", label: "HOME", href: "/" },
  { id: "predict", icon: "◈", label: "PREDICT", href: "/predict" },
  { id: "screener", icon: "⊟", label: "SCREEN", href: "/screener" },
  { id: "portfolio", icon: "▤", label: "FOLIO", href: "/portfolio" },
  { id: "settings", icon: "⚙", label: "ACCOUNT", href: "/settings" },
];

export function TopBar() {
  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        background: "rgba(0,0,0,0.96)",
        backdropFilter: "blur(20px)",
        borderBottom: `1px solid ${T.border}`,
        padding: "13px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <Link href="/" style={{ textDecoration: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 7,
              background: T.green,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 15,
              fontWeight: 900,
              color: "#000",
              fontFamily: "monospace",
            }}
          >
            {BRAND.logoLetter}
          </div>
          <span
            style={{
              fontWeight: 900,
              fontSize: 18,
              color: T.text,
              letterSpacing: 0.5,
              fontFamily: "monospace",
            }}
          >
            {BRAND.name}
          </span>
        </div>
      </Link>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: T.green,
            animation: "pulse 2s infinite",
          }}
        />
        <span style={{ color: T.green, fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>
          LIVE
        </span>
      </div>
    </div>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const active = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div
      style={{
        position: "fixed",
        bottom: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: 480,
        background: "rgba(0,0,0,0.97)",
        backdropFilter: "blur(20px)",
        borderTop: `1px solid ${T.border}`,
        display: "flex",
        padding: "10px 0 18px",
        zIndex: 20,
      }}
    >
      {TABS.map((t) => {
        const on = active(t.href);
        return (
          <button
            key={t.id}
            onClick={() => router.push(t.href)}
            style={{
              flex: 1,
              background: "none",
              border: "none",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
              padding: 0,
            }}
          >
            <span style={{ fontSize: 18, color: on ? T.green : T.muted, transition: "color 0.15s" }}>
              {t.icon}
            </span>
            <span
              style={{
                fontSize: 8.5,
                fontWeight: 800,
                letterSpacing: 1,
                color: on ? T.green : T.muted,
                transition: "color 0.15s",
              }}
            >
              {t.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function AccountChip() {
  const { user, configured } = useAuth();
  if (!configured) return null;
  return (
    <Link
      href="/settings"
      style={{
        color: user ? T.green : T.muted,
        fontSize: 11,
        textDecoration: "none",
        fontFamily: "monospace",
      }}
    >
      {user ? user.email?.split("@")[0] : "Sign in"}
    </Link>
  );
}
