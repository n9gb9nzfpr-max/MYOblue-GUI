import type { Quote, OHLCBar, ChartRange } from "@/types";

const BASE = "https://api.polygon.io";
const KEY  = () => process.env.POLYGON_API_KEY || "";

async function polyFetch(path: string, revalidate = 30) {
  const sep = path.includes("?") ? "&" : "?";
  const url = `${BASE}${path}${sep}apiKey=${KEY()}`;
  const res = await fetch(url, { next: { revalidate } });
  if (!res.ok) throw new Error(`Polygon ${res.status}: ${path}`);
  return res.json();
}

// ── Snapshot (single ticker) ──────────────────────────────────────────────────
export async function getSnapshot(ticker: string): Promise<Quote | null> {
  try {
    const data = await polyFetch(
      `/v2/snapshot/locale/us/markets/stocks/tickers/${encodeURIComponent(ticker.toUpperCase())}`,
      15,
    );
    const t = data?.ticker;
    if (!t) return null;

    const price     = t.min?.c ?? t.day?.c ?? t.lastTrade?.p ?? 0;
    const prevClose = t.prevDay?.c ?? 0;
    const change    = price - prevClose;

    return {
      ticker:    ticker.toUpperCase(),
      name:      "",
      price,
      change,
      changePct: prevClose ? (change / prevClose) * 100 : 0,
      high:      t.day?.h ?? 0,
      low:       t.day?.l ?? 0,
      volume:    t.day?.v ?? 0,
      marketCap: 0,
      exchange:  t.lastTrade?.x ?? "",
      currency:  "USD",
    };
  } catch {
    return null;
  }
}

// ── Snapshot (multiple tickers) ───────────────────────────────────────────────
export async function getMultipleSnapshots(tickers: string[]): Promise<Quote[]> {
  if (!tickers.length) return [];
  try {
    const data = await polyFetch(
      `/v2/snapshot/locale/us/markets/stocks/tickers?tickers=${tickers.map(t => t.toUpperCase()).join(",")}`,
      15,
    );
    return (data?.tickers ?? []).map((t: Record<string, unknown>) => {
      const day     = t.day as Record<string, number> | undefined;
      const prevDay = t.prevDay as Record<string, number> | undefined;
      const min     = t.min as Record<string, number> | undefined;
      const lastTrd = t.lastTrade as Record<string, number> | undefined;

      const price     = min?.c ?? day?.c ?? lastTrd?.p ?? 0;
      const prevClose = prevDay?.c ?? 0;
      const change    = price - prevClose;

      return {
        ticker:    t.ticker as string,
        name:      "",
        price,
        change,
        changePct: prevClose ? (change / prevClose) * 100 : 0,
        high:      day?.h ?? 0,
        low:       day?.l ?? 0,
        volume:    day?.v ?? 0,
        marketCap: 0,
        exchange:  "",
        currency:  "USD",
      } satisfies Quote;
    });
  } catch {
    return [];
  }
}

// ── Ticker details (name, market cap, etc.) ───────────────────────────────────
export async function getTickerDetails(ticker: string) {
  try {
    const data = await polyFetch(`/v3/reference/tickers/${ticker.toUpperCase()}`, 3600);
    return data?.results ?? null;
  } catch {
    return null;
  }
}

// ── OHLCV aggregates ──────────────────────────────────────────────────────────
export async function getAggregates(
  ticker: string,
  multiplier: number,
  timespan: string,
  from: string,
  to: string,
  limit = 500,
): Promise<OHLCBar[]> {
  try {
    const data = await polyFetch(
      `/v2/aggs/ticker/${ticker.toUpperCase()}/range/${multiplier}/${timespan}/${from}/${to}?adjusted=true&sort=asc&limit=${limit}`,
      60,
    );
    return (data?.results ?? []).map((b: Record<string, number>) => ({
      t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v,
    }));
  } catch {
    return [];
  }
}

// ── Chart data for a range ────────────────────────────────────────────────────
export async function getChartData(ticker: string, range: ChartRange): Promise<OHLCBar[]> {
  const now   = new Date();
  const to    = now.toISOString().split("T")[0];
  const minus = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return d.toISOString().split("T")[0];
  };

  const configs: Record<ChartRange, { mult: number; span: string; from: string; limit: number }> = {
    "1D":  { mult: 1,  span: "minute", from: to,         limit: 480  },
    "1W":  { mult: 30, span: "minute", from: minus(7),   limit: 336  },
    "1M":  { mult: 1,  span: "day",    from: minus(30),  limit: 30   },
    "3M":  { mult: 1,  span: "day",    from: minus(90),  limit: 90   },
    "1Y":  { mult: 1,  span: "day",    from: minus(365), limit: 365  },
  };

  const cfg = configs[range];
  return getAggregates(ticker, cfg.mult, cfg.span, cfg.from, to, cfg.limit);
}

// ── 52-week high / low ────────────────────────────────────────────────────────
export async function get52WeekRange(
  ticker: string,
): Promise<{ high52w: number; low52w: number } | null> {
  try {
    const to   = new Date().toISOString().split("T")[0];
    const from = new Date(Date.now() - 365 * 86400000).toISOString().split("T")[0];
    const bars = await getAggregates(ticker, 1, "day", from, to, 365);
    if (!bars.length) return null;
    return {
      high52w: Math.max(...bars.map(b => b.h)),
      low52w:  Math.min(...bars.map(b => b.l)),
    };
  } catch {
    return null;
  }
}

// ── Options chain (for IV percentile) ────────────────────────────────────────
export async function getOptionsSnapshot(ticker: string): Promise<unknown[]> {
  try {
    const data = await polyFetch(
      `/v3/snapshot/options/${ticker.toUpperCase()}?limit=50`,
      300,
    );
    return data?.results ?? [];
  } catch {
    return [];
  }
}

export function computeIVPercentile(options: unknown[]): number {
  type Option = { details?: { implied_volatility?: number } };
  const ivs = (options as Option[])
    .map(o => o.details?.implied_volatility)
    .filter((v): v is number => typeof v === "number");

  if (!ivs.length) return 50;
  const avg    = ivs.reduce((a, b) => a + b, 0) / ivs.length;
  const sorted = [...ivs].sort((a, b) => a - b);
  const rank   = sorted.filter(iv => iv <= avg).length;
  return Math.round((rank / sorted.length) * 100);
}
