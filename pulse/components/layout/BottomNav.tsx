"use client";
import { usePathname, useRouter } from "next/navigation";
import { T } from "@/lib/theme";

const TABS = [
  { id: "home",     href: "/",          icon: "⌂", label: "HOME"    },
  { id: "predict",  href: "/predict/",  icon: "◈", label: "PREDICT" },
  { id: "screener", href: "/screener",  icon: "⊟", label: "SCREEN"  },
  { id: "portfolio",href: "/portfolio", icon: "◫", label: "P&L"     },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const router   = useRouter();

  const active = (href: string) => {
    if (href === "/" ) return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div
      style={{
        position:       "fixed",
        bottom:         0,
        left:           "50%",
        transform:      "translateX(-50%)",
        width:          "100%",
        maxWidth:       480,
        background:     "rgba(0,0,0,0.97)",
        backdropFilter: "blur(20px)",
        borderTop:      `1px solid ${T.border}`,
        display:        "flex",
        padding:        "10px 0 18px",
        zIndex:         20,
      }}
    >
      {TABS.map(t => {
        const isActive = active(t.href);
        return (
          <button
            key={t.id}
            onClick={() => router.push(t.href)}
            style={{
              flex:           1,
              background:     "none",
              border:         "none",
              cursor:         "pointer",
              display:        "flex",
              flexDirection:  "column",
              alignItems:     "center",
              gap:            3,
              padding:        0,
            }}
          >
            <span
              style={{
                fontSize:   19,
                color:      isActive ? T.green : T.muted,
                transition: "color 0.15s",
              }}
            >
              {t.icon}
            </span>
            <span
              style={{
                fontSize:      9,
                fontWeight:    800,
                letterSpacing: 1.5,
                color:         isActive ? T.green : T.muted,
                transition:    "color 0.15s",
              }}
            >
              {t.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
