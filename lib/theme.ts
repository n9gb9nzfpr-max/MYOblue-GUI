// ─── PULSE Theme ──────────────────────────────────────────────────────────────
// Black / green / red terminal aesthetic. Kept identical to the original
// single-file prototype so the visual identity is preserved exactly.
export const T = {
  bg: "#000000",
  surface: "#0A0A0A",
  card: "#111111",
  border: "#1C1C1C",
  borderHi: "#2A2A2A",
  green: "#00FF41",
  greenDim: "#00C032",
  greenBg: "#00FF4110",
  red: "#FF3131",
  redDim: "#CC2020",
  redBg: "#FF313110",
  amber: "#FFB800",
  muted: "#444444",
  dim: "#2A2A2A",
  text: "#E8E8E8",
  textSub: "#666666",
} as const;

export type Theme = typeof T;
