import type { Config } from "tailwindcss";

/**
 * PULSE theme — black / green / red terminal aesthetic.
 * Mirrors the values in lib/theme.ts so colors can be used either via
 * Tailwind utility classes (e.g. text-pulse-green) or the T object inline.
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pulse: {
          bg: "#000000",
          surface: "#0A0A0A",
          card: "#111111",
          border: "#1C1C1C",
          borderHi: "#2A2A2A",
          green: "#00FF41",
          greenDim: "#00C032",
          red: "#FF3131",
          redDim: "#CC2020",
          amber: "#FFB800",
          muted: "#444444",
          dim: "#2A2A2A",
          text: "#E8E8E8",
          textSub: "#666666",
        },
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      keyframes: {
        spin: { to: { transform: "rotate(360deg)" } },
        fadeUp: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        pulse: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.3" },
        },
      },
      animation: {
        spin: "spin 0.7s linear infinite",
        fadeUp: "fadeUp 0.25s ease",
        pulse: "pulse 2s infinite",
      },
      maxWidth: {
        app: "480px",
      },
    },
  },
  plugins: [],
};

export default config;
