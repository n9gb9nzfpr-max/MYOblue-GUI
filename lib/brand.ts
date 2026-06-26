// ─── Brand ────────────────────────────────────────────────────────────────────
export const BRAND = {
  name: "DIVINE",
  tagline: "AI Stock Prediction",
  logoLetter: "D",
  // Default watchlist seeded for new / signed-out users
  defaultTickers: ["NVDA", "MU", "AAPL", "AMD", "TSLA", "META"],
  // Market overview symbols shown on the home screen
  marketOverview: ["SPY", "QQQ", "VIX"],
} as const;
