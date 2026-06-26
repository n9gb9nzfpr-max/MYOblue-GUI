"use client";
import { T } from "@/lib/theme";

export function Header() {
  return (
    <div
      style={{
        position:       "sticky",
        top:            0,
        zIndex:         20,
        background:     "rgba(0,0,0,0.96)",
        backdropFilter: "blur(20px)",
        borderBottom:   `1px solid ${T.border}`,
        padding:        "13px 16px",
        display:        "flex",
        alignItems:     "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width:          30,
            height:         30,
            borderRadius:   7,
            background:     T.green,
            display:        "flex",
            alignItems:     "center",
            justifyContent: "center",
            fontSize:       15,
            fontWeight:     900,
            color:          "#000",
            fontFamily:     "monospace",
          }}
        >
          P
        </div>
        <span
          style={{
            fontWeight:    900,
            fontSize:      18,
            color:         T.text,
            letterSpacing: -0.5,
            fontFamily:    "monospace",
          }}
        >
          PULSE
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div
          style={{
            width:        7,
            height:       7,
            borderRadius: "50%",
            background:   T.green,
            animation:    "pulseDot 2s infinite",
          }}
        />
        <span style={{ color: T.green, fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>LIVE</span>
      </div>
    </div>
  );
}
