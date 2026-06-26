"use client";
import { T } from "@/lib/theme";

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      style={{
        display:      "inline-block",
        width:        size,
        height:       size,
        border:       `2px solid ${T.dim}`,
        borderTop:    `2px solid ${T.green}`,
        borderRadius: "50%",
        animation:    "spin 0.7s linear infinite",
        flexShrink:   0,
      }}
    />
  );
}
