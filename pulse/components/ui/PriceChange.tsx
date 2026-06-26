import { T } from "@/lib/theme";

type Props = {
  pct:  string | number;
  abs?: string | number;
  size?: "sm" | "md" | "lg";
};

export function PriceChange({ pct, abs, size = "md" }: Props) {
  const val   = parseFloat(String(pct));
  const up    = val >= 0;
  const color = up ? T.green : T.red;
  const fs    = size === "lg" ? 22 : size === "md" ? 15 : 12;

  return (
    <span style={{ color, fontWeight: 700, fontSize: fs, fontFamily: "monospace" }}>
      {up ? "▲" : "▼"}{" "}
      {abs !== undefined ? `$${Math.abs(parseFloat(String(abs))).toFixed(2)}  ` : ""}
      {up ? "+" : ""}{parseFloat(String(pct)).toFixed(2)}%
    </span>
  );
}
