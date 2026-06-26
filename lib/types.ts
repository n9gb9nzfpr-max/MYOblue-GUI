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

// ─── Charting (Section 2) ──────────────────────────────────────────────────────
export type ChartRange = "1D" | "1W" | "1M" | "3M" | "1Y";

export interface OHLCBar {
  t: number; // epoch ms
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

// ─── Accounts (Section 4) ──────────────────────────────────────────────────────
export interface Profile {
  id: string;
  email: string | null;
  subscription_status: "free" | "pro" | "trialing" | "past_due" | "canceled";
  stripe_customer_id: string | null;
  predictions_used_today: number;
  predictions_reset_at: string | null;
}

export interface WatchlistItem {
  id: string;
  user_id: string;
  ticker: string;
  created_at: string;
}

export interface PredictionRecord {
  id: string;
  user_id: string;
  ticker: string;
  signal: string;
  confidence: number;
  price_target: string | null;
  price_at_prediction: number | null;
  summary: string | null;
  payload: Analysis | null;
  created_at: string;
}

export interface Position {
  id: string;
  user_id: string;
  ticker: string;
  shares: number;
  avg_cost: number;
  created_at: string;
}

export interface Alert {
  id: string;
  user_id: string;
  ticker: string;
  type: "price_above" | "price_below" | "signal_change";
  threshold: number | null;
  last_signal: string | null;
  active: boolean;
  triggered_at: string | null;
  created_at: string;
}
