export type Signal = "BULLISH" | "BEARISH" | "NEUTRAL";
export type Trend = "UPTREND" | "DOWNTREND" | "SIDEWAYS";
export type Momentum = "STRONG" | "MODERATE" | "WEAK";
export type Volatility = "HIGH" | "MEDIUM" | "LOW";
export type Rating = "BUY" | "HOLD" | "SELL";
export type EarningsSetup = "FAVORABLE" | "UNFAVORABLE" | "NEUTRAL";
export type FlowType = "ACCUMULATING" | "DISTRIBUTING" | "NEUTRAL";
export type SentimentType = "POSITIVE" | "NEGATIVE" | "NEUTRAL";
export type SPYRelation = "OUTPERFORMING" | "UNDERPERFORMING" | "IN-LINE";
export type SubscriptionTier = "free" | "pro";

export type Quote = {
  ticker:    string;
  name:      string;
  price:     number;
  change:    number;
  changePct: number;
  high:      number;
  low:       number;
  volume:    number;
  marketCap: number;
  exchange:  string;
  currency:  string;
};

export type OHLCBar = {
  t: number;  // timestamp ms
  o: number;  // open
  h: number;  // high
  l: number;  // low
  c: number;  // close
  v: number;  // volume
};

export type NewsHeadline = {
  headline:  string;
  source:    string;
  sentiment: SentimentType;
  hoursAgo:  number;
};

export type Analysis = {
  ticker:          string;
  companyName:     string;
  sector:          string;
  signal:          Signal;
  confidence:      number;
  priceTarget:     string;
  timeframe:       string;
  expectedMove:    string;
  summary:         string;
  catalysts:       string[];
  risks:           string[];
  technicals: {
    trend:         Trend;
    momentum:      Momentum;
    volatility:    Volatility;
    ivPercentile:  number;
  };
  earningsSetup: {
    daysToEarnings:         number | null;
    nextEarningsDate:       string | null;
    expectedEarningsMove:   string | null;
    historicalAvgMove:      string | null;
    setup:                  EarningsSetup | null;
  };
  sectorMomentum: {
    score:               number;
    vsSpY:               SPYRelation;
    institutionalFlow:   FlowType;
  };
  analystConsensus: {
    rating:       Rating;
    avgTarget:    string;
    numAnalysts:  number;
  };
  newsHeadlines: NewsHeadline[];
  keyStats: {
    marketCap: string;
    volume:    string;
    high52w:   string;
    low52w:    string;
  };
  // Injected from Polygon live data
  livePrice?:      string;
  liveChangePct?:  string;
  liveChange?:     string;
  liveVolume?:     string;
  liveMktCap?:     string;
};

export type ScreenResult = {
  ticker:       string;
  name:         string;
  price:        string;
  changePct:    number;
  signal:       Signal;
  confidence:   number;
  reason:       string;
  expectedMove: string;
  catalyst:     string;
};

export type WatchlistEntry = {
  id:       string;
  ticker:   string;
  addedAt:  string;
};

export type Alert = {
  id:          string;
  userId:      string;
  ticker:      string;
  type:        "price_above" | "price_below" | "signal_change";
  threshold?:  number;
  isActive:    boolean;
  triggeredAt: string | null;
  createdAt:   string;
};

export type UserProfile = {
  id:                   string;
  email:                string;
  subscriptionTier:     SubscriptionTier;
  stripeCustomerId?:    string;
  predictionsUsedToday: number;
  predictionsResetAt:   string;
};

export type ChartRange = "1D" | "1W" | "1M" | "3M" | "1Y";
