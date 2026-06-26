import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PULSE — AI Stock Prediction",
  description:
    "AI-powered stock analysis and prediction grounded in real-time market data.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        style={{
          background: "#000000",
          minHeight: "100vh",
          margin: 0,
          fontFamily: "-apple-system, 'SF Pro Display', sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
