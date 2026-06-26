import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header }    from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";

export const metadata: Metadata = {
  title:       "PULSE — AI Stock Predictions",
  description: "Real-time AI-powered stock analysis, predictions, and screening powered by Claude and Polygon.io",
  icons:       { icon: "/favicon.ico" },
  openGraph: {
    title:       "PULSE — AI Stock Predictions",
    description: "Real-time AI-powered stock analysis with live market data",
    type:        "website",
  },
};

export const viewport: Viewport = {
  width:        "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ background: "#000", minHeight: "100vh" }}>
        <div
          style={{
            maxWidth: 480,
            margin:   "0 auto",
            position: "relative",
            minHeight: "100vh",
          }}
        >
          <Header />
          <main style={{ paddingBottom: 80 }} className="fade-up">
            {children}
          </main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
