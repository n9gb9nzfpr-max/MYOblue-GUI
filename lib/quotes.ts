import type { Quote } from "./types";

// ─── Quote source ─────────────────────────────────────────────────────────────
// NOTE: Section 1 placeholder. This uses the Yahoo Finance public chart endpoint
// (CORS-friendly) so the watchlist renders live data during scaffolding. In
// Section 2 this is replaced by the Polygon.io REST API (server-side) plus a
// WebSocket stream for the watchlist.

export async function fetchQuote(ticker: string): Promise<Quote | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=2d`;
    const res = await fetch(url);
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta) return null;
    const price = meta.regularMarketPrice;
    const prev = meta.chartPreviousClose || meta.previousClose;
    const change = price - prev;
    const changePct = (change / prev) * 100;
    return {
      ticker: ticker.toUpperCase(),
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

export async function fetchMultipleQuotes(tickers: string[]): Promise<Quote[]> {
  const results = await Promise.all(tickers.map(fetchQuote));
  return results.filter((q): q is Quote => Boolean(q));
}
