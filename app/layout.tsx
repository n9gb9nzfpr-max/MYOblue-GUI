import type { Metadata, Viewport } from "next";
import "./globals.css";
import { T } from "@/lib/theme";
import { TopBar, BottomNav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "DIVINE — AI Stock Prediction",
  description:
    "AI-powered stock analysis and prediction grounded in real-time Polygon market data and live web search.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          background: T.bg,
          minHeight: "100vh",
          margin: 0,
          fontFamily: "-apple-system, 'SF Pro Display', sans-serif",
        }}
      >
        <div
          style={{
            background: T.bg,
            minHeight: "100vh",
            maxWidth: 480,
            margin: "0 auto",
            color: T.text,
            position: "relative",
          }}
        >
          <TopBar />
          {children}
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
