import { T } from "@/lib/theme";
import type { CSSProperties, ReactNode } from "react";

type Props = { children: ReactNode; style?: CSSProperties };

export function Card({ children, style = {} }: Props) {
  return (
    <div
      style={{
        background:   T.card,
        border:       `1px solid ${T.border}`,
        borderRadius: 10,
        padding:      "16px",
        marginBottom: 10,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
