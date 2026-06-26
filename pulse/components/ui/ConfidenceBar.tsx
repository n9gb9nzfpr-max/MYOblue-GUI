"use client";
import { T } from "@/lib/theme";

export function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 70 ? T.green : value >= 45 ? T.yellow : T.red;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ color: T.textSub, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" }}>
          AI Confidence
        </span>
        <span style={{ color, fontSize: 12, fontWeight: 800, fontFamily: "monospace" }}>
          {value}%
        </span>
      </div>
      <div style={{ height: 3, background: T.dim, borderRadius: 2 }}>
        <div
          style={{
            height:     "100%",
            width:      `${value}%`,
            background: color,
            borderRadius: 2,
            transition: "width 1.2s cubic-bezier(.4,0,.2,1)",
          }}
        />
      </div>
    </div>
  );
}
