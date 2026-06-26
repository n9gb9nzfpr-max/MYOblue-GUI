import "server-only";
import { config, features } from "./config";
import type { Quote, OHLCBar, ChartRange } from "./types";

// ─── Polygon.io REST client (Section 2) ────────────────────────────────────────
// Real-time quotes, OHLCV aggregates, options-derived IV, 52-week range.
// Falls back to the Yahoo public chart endpoint when POLYGON_API_KEY is absent
// so the app stays functional without a paid data key.

const BASE = "https://api.polygon.io";

async function pg<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  if (!features.polygon) return null;
  const url = new URL(BASE + path);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  url.searchParams.set("apiKey", config.polygonKey);
  try {
    const res = await fetch(url.toString(), { next: { revalidate: 10 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface PolySnapshot {
  ticker?: {
    day?: { o: number; h: number; l: number; c: number; v: number };
    prevDay?: { c: number; v: number };
    lastTrade?: { p: number };
    todaysChange?: number;
    todaysChangePerc?: number;
  };
}

interface PolyTickerDetails {
  results?: {
    name?: string;
    market_cap?: number;
    primary_exchange?: string;
    currency_name?: string;
  };
}

// ─── Quotes ────────────────────────────────────────────────────────────────────
export async function getQuote(ticker: string): Promise<Quote | null> {
  const t = ticker.toUpperCase();
  if (!features.polygon) return yahooQuote(t);

  const snap = await pg<PolySnapshot>(`/v2/snapshot/locale/us/markets/stocks/tickers/${t}`);
  const tk = snap?.ticker;
  if (!tk) return yahooQuote(t);

  const price = tk.lastTrade?.p ?? tk.day?.c ?? tk.prevDay?.c ?? 0;
  const prev = tk.prevDay?.c ?? price;
  const change = tk.todaysChange ?? price - prev;
  const changePct = tk.todaysChangePerc ?? (prev ? (change / prev) * 100 : 0);

  const details = await pg<PolyTickerDetails>(`/v3/reference/tickers/${t}`);

  return {
    ticker: t,
    price: price?.toFixed(2),
    change: change?.toFixed(2),
    changePct: changePct?.toFixed(2),
    high: tk.day?.h?.toFixed(2),
    low: tk.day?.l?.toFixed(2),
    volume: tk.day?.v ?? tk.prevDay?.v,
    marketCap: details?.results?.market_cap,
    name: details?.results?.name || t,
    exchange: details?.results?.primary_exchange,
    currency: details?.results?.currency_name?.toUpperCase() || "USD",
  };
}

export async function getQuotes(tickers: string[]): Promise<Quote[]> {
  const out = await Promise.all(tickers.map(getQuote));
  return out.filter((q): q is Quote => Boolean(q));
}

// ─── 52-week high / low ────────────────────────────────────────────────────────
export async function get52Week(ticker: string): Promise<{ high52w?: string; low52w?: string }> {
  const bars = await getAggregates(ticker, "1Y");
  if (!bars.length) return {};
  let hi = -Infinity;
  let lo = Infinity;
  for (const b of bars) {
    if (b.h > hi) hi = b.h;
    if (b.l < lo) lo = b.l;
  }
  return {
    high52w: isFinite(hi) ? `$${hi.toFixed(2)}` : undefined,
    low52w: isFinite(lo) ? `$${lo.toFixed(2)}` : undefined,
  };
}

// ─── OHLCV aggregates (price chart) ────────────────────────────────────────────
const RANGE_CFG: Record<ChartRange, { mult: number; span: string; days: number }> = {
  "1D": { mult: 5, span: "minute", days: 1 },
  "1W": { mult: 30, span: "minute", days: 7 },
  "1M": { mult: 1, span: "day", days: 31 },
  "3M": { mult: 1, span: "day", days: 93 },
  "1Y": { mult: 1, span: "day", days: 372 },
};

interface PolyAggs {
  results?: { t: number; o: number; h: number; l: number; c: number; v: number }[];
}

export async function getAggregates(ticker: string, range: ChartRange): Promise<OHLCBar[]> {
  const t = ticker.toUpperCase();
  const cfg = RANGE_CFG[range];
  const to = new Date();
  const from = new Date(to.getTime() - cfg.days * 864e5);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  if (features.polygon) {
    const data = await pg<PolyAggs>(
      `/v2/aggs/ticker/${t}/range/${cfg.mult}/${cfg.span}/${fmt(from)}/${fmt(to)}`,
      { adjusted: "true", sort: "asc", limit: "5000" }
    );
    if (data?.results?.length) {
      return data.results.map((r) => ({ t: r.t, o: r.o, h: r.h, l: r.l, c: r.c, v: r.v }));
    }
  }
  return yahooAggregates(t, range);
}

// ─── Options-derived IV percentile (Section 2) ─────────────────────────────────
interface PolyOptionsSnapshot {
  results?: {
    implied_volatility?: number;
    details?: { contract_type?: string };
  }[];
}

export async function getIvPercentile(ticker: string): Promise<number | null> {
  if (!features.polygon) return null;
  const data = await pg<PolyOptionsSnapshot>(
    `/v3/snapshot/options/${ticker.toUpperCase()}`,
    { limit: "100" }
  );
  const ivs = (data?.results || [])
    .map((r) => r.implied_volatility)
    .filter((v): v is number => typeof v === "number" && v > 0);
  if (!ivs.length) return null;
  // Approximate "IV percentile" as the current near-the-money IV mapped onto a
  // 0–100 scale (annualised IV of ~80%+ reads as elevated). A true IV-rank needs
  // a year of historical IV; this is a reasonable real-data proxy.
  const avg = ivs.reduce((a, b) => a + b, 0) / ivs.length;
  return Math.max(0, Math.min(100, Math.round(avg * 100)));
}

// ─── Yahoo Finance fallback (no key required) ──────────────────────────────────
async function yahooQuote(ticker: string): Promise<Quote | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=2d`;
    const res = await fetch(url, { next: { revalidate: 10 } });
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta) return null;
    const price = meta.regularMarketPrice;
    const prev = meta.chartPreviousClose || meta.previousClose;
    const change = price - prev;
    const changePct = prev ? (change / prev) * 100 : 0;
    return {
      ticker,
      price: price?.toFixed(2),
      change: change?.toFixed(2),
      changePct: changePct?.toFixed(2),
      high: meta.regularMarketDayHigh?.toFixed(2),
      low: meta.regularMarketDayLow?.toFixed(2),
      volume: meta.regularMarketVolume,
      marketCap: meta.marketCap,
      name: meta.longName || meta.shortName || ticker,
      exchange: meta.exchangeName,
      currency: meta.currency || "USD",
    };
  } catch {
    return null;
  }
}

const YH_RANGE: Record<ChartRange, { interval: string; range: string }> = {
  "1D": { interval: "5m", range: "1d" },
  "1W": { interval: "30m", range: "5d" },
  "1M": { interval: "1d", range: "1mo" },
  "3M": { interval: "1d", range: "3mo" },
  "1Y": { interval: "1d", range: "1y" },
};

async function yahooAggregates(ticker: string, range: ChartRange): Promise<OHLCBar[]> {
  try {
    const { interval, range: r } = YH_RANGE[range];
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=${interval}&range=${r}`;
    const res = await fetch(url, { next: { revalidate: 30 } });
    const data = await res.json();
    const result = data?.chart?.result?.[0];
    const ts: number[] = result?.timestamp || [];
    const q = result?.indicators?.quote?.[0] || {};
    const bars: OHLCBar[] = [];
    for (let i = 0; i < ts.length; i++) {
      if (q.close?.[i] == null) continue;
      bars.push({
        t: ts[i] * 1000,
        o: q.open?.[i] ?? q.close[i],
        h: q.high?.[i] ?? q.close[i],
        l: q.low?.[i] ?? q.close[i],
        c: q.close[i],
        v: q.volume?.[i] ?? 0,
      });
    }
    return bars;
  } catch {
    return [];
  }
}
