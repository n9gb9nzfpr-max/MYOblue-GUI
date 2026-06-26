// ─── Shared domain types ──────────────────────────────────────────────────────

export interface Quote {
  ticker: string;
  price?: string;
  change?: string;
  changePct?: string;
  high?: string;
  low?: string;
  volume?: number;
  marketCap?: number;
  name?: string;
  exchange?: string;
  currency?: string;
}

export interface Technicals {
  trend?: "UPTREND" | "DOWNTREND" | "SIDEWAYS";
  momentum?: "STRONG" | "MODERATE" | "WEAK";
  volatility?: "HIGH" | "MEDIUM" | "LOW";
  ivPercentile?: number;
}

export interface NewsHeadline {
  headline: string;
  source: string;
  sentiment: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  hoursAgo: number;
}

export interface Analysis {
  ticker: string;
  companyName?: string;
  sector?: string;
  signal: "BULLISH" | "BEARISH" | "NEUTRAL";
  confidence: number;
  priceTarget?: string;
  timeframe?: string;
  expectedMove?: string;
  summary?: string;
  catalysts?: string[];
  risks?: string[];
  technicals?: Technicals;
  earningsSetup?: {
    daysToEarnings?: number | null;
    nextEarningsDate?: string | null;
    expectedEarningsMove?: string | null;
    historicalAvgMove?: string | null;
    setup?: "FAVORABLE" | "UNFAVORABLE" | "NEUTRAL" | null;
  };
  sectorMomentum?: {
    score?: number;
    vsSpY?: "OUTPERFORMING" | "UNDERPERFORMING" | "IN-LINE";
    institutionalFlow?: "ACCUMULATING" | "DISTRIBUTING" | "NEUTRAL";
  };
  analystConsensus?: {
    rating?: "BUY" | "HOLD" | "SELL";
    avgTarget?: string;
    numAnalysts?: number;
  };
  newsHeadlines?: NewsHeadline[];
  keyStats?: {
    marketCap?: string;
    volume?: string;
    high52w?: string;
    low52w?: string;
  };
  // live values merged in from the quote source
  livePrice?: string;
  liveChangePct?: string;
  liveChange?: string;
  liveVolume?: string;
  liveMktCap?: string;
}

export interface ScreenResult {
  ticker: string;
  name: string;
  price: string;
  changePct: number;
  signal: "BULLISH" | "BEARISH" | "NEUTRAL";
  confidence: number;
  reason: string;
  expectedMove: string;
  catalyst: string;
}
