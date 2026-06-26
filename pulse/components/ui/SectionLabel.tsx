import { T } from "@/lib/theme";

export function SectionLabel({ text }: { text: string }) {
  return (
    <div
      style={{
        color:          T.muted,
        fontSize:       10,
        fontWeight:     800,
        letterSpacing:  2,
        textTransform:  "uppercase",
        marginBottom:   12,
      }}
    >
      {text}
    </div>
  );
}
