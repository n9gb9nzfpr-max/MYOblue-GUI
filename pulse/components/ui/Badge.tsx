import { T } from "@/lib/theme";

type Props = { label: string; color?: string };

export function Badge({ label, color }: Props) {
  const c =
    color ??
    (label === "BULLISH" || label === "BUY"
      ? T.green
      : label === "BEARISH" || label === "SELL"
      ? T.red
      : T.muted);

  return (
    <span
      style={{
        fontSize:      10,
        fontWeight:    800,
        letterSpacing: 1.5,
        color:         c,
        border:        `1px solid ${c}50`,
        background:    `${c}12`,
        borderRadius:  3,
        padding:       "2px 7px",
        textTransform: "uppercase",
        whiteSpace:    "nowrap",
      }}
    >
      {label}
    </span>
  );
}
