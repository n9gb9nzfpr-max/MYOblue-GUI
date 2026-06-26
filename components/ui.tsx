"use client";

import type { CSSProperties, ReactNode } from "react";
import { T } from "@/lib/theme";

// ─── Shared presentational components ──────────────────────────────────────────

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: size,
        height: size,
        border: `2px solid ${T.dim}`,
        borderTop: `2px solid ${T.green}`,
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
      }}
    />
  );
}

export function Badge({ label, color }: { label: string; color?: string }) {
  const c =
    color ||
    (label === "BULLISH" ? T.green : label === "BEARISH" ? T.red : T.muted);
  return (
    <span
      style={{
        fontSize: 10,
        fontWeight: 800,
        letterSpacing: 1.5,
        color: c,
        border: `1px solid ${c}50`,
        background: `${c}12`,
        borderRadius: 3,
        padding: "2px 7px",
        textTransform: "uppercase",
      }}
    >
      {label}
    </span>
  );
}

export function PriceChange({
  pct,
  abs,
  size = "md",
}: {
  pct?: string | number;
  abs?: string | number;
  size?: "sm" | "md" | "lg";
}) {
  const up = parseFloat(String(pct)) >= 0;
  const color = up ? T.green : T.red;
  const fs = size === "lg" ? 22 : size === "md" ? 15 : 12;
  return (
    <span
      style={{ color, fontWeight: 700, fontSize: fs, fontFamily: "monospace" }}
    >
      {up ? "▲" : "▼"} {abs !== undefined ? `$${Math.abs(Number(abs))}  ` : ""}
      {up ? "+" : ""}
      {pct}%
    </span>
  );
}

export function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 70 ? T.green : value >= 45 ? T.amber : T.red;
  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 5,
        }}
      >
        <span
          style={{
            color: T.textSub,
            fontSize: 11,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          AI Confidence
        </span>
        <span
          style={{
            color,
            fontSize: 12,
            fontWeight: 800,
            fontFamily: "monospace",
          }}
        >
          {value}%
        </span>
      </div>
      <div style={{ height: 3, background: T.dim, borderRadius: 2 }}>
        <div
          style={{
            height: "100%",
            width: `${value}%`,
            background: color,
            borderRadius: 2,
            transition: "width 1.2s cubic-bezier(.4,0,.2,1)",
          }}
        />
      </div>
    </div>
  );
}

export function StatRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value?: ReactNode;
  valueColor?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "8px 0",
        borderBottom: `1px solid ${T.dim}`,
      }}
    >
      <span style={{ color: T.textSub, fontSize: 12 }}>{label}</span>
      <span
        style={{
          color: valueColor || T.text,
          fontSize: 13,
          fontWeight: 600,
          fontFamily: "monospace",
        }}
      >
        {value || "—"}
      </span>
    </div>
  );
}

export function Card({
  children,
  style = {},
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 10,
        padding: "16px",
        marginBottom: 10,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function SectionLabel({ text }: { text: string }) {
  return (
    <div
      style={{
        color: T.muted,
        fontSize: 10,
        fontWeight: 800,
        letterSpacing: 2,
        textTransform: "uppercase",
        marginBottom: 12,
      }}
    >
      {text}
    </div>
  );
}
