import { T } from "@/lib/theme";

type Props = {
  label:       string;
  value?:      string | number | null;
  valueColor?: string;
};

export function StatRow({ label, value, valueColor }: Props) {
  return (
    <div
      style={{
        display:        "flex",
        justifyContent: "space-between",
        alignItems:     "center",
        padding:        "8px 0",
        borderBottom:   `1px solid ${T.dim}`,
      }}
    >
      <span style={{ color: T.textSub, fontSize: 12 }}>{label}</span>
      <span style={{ color: valueColor ?? T.text, fontSize: 13, fontWeight: 600, fontFamily: "monospace" }}>
        {value ?? "—"}
      </span>
    </div>
  );
}
