export const T = {
  bg:       "#000000",
  surface:  "#0A0A0A",
  card:     "#111111",
  border:   "#1C1C1C",
  borderHi: "#2A2A2A",
  green:    "#00FF41",
  greenDim: "#00C032",
  greenBg:  "#00FF4110",
  red:      "#FF3131",
  redDim:   "#CC2020",
  redBg:    "#FF313110",
  muted:    "#444444",
  dim:      "#2A2A2A",
  text:     "#E8E8E8",
  textSub:  "#666666",
  yellow:   "#FFB800",
} as const;

export type Theme = typeof T;
