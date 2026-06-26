import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import {
  getSnapshot, getTickerDetails, get52WeekRange,
  getOptionsSnapshot, computeIVPercentile,
} from "@/lib/polygon";
import { fmtVol, fmtMktCap } from "@/lib/utils";

export const dynamic    = "force-dynamic";
export const maxDuration = 60;

const anthropic = new Anthropic({
  apiKey:         process.env.ANTHROPIC_API_KEY!,
  defaultHeaders: { "anthropic-beta": "web-search-2025-03-05" },
});

function buildPrompt(
  ticker: string,
  quoteStr: string,
  extraContext: string,
  today: string,
): string {
  return `You are a senior quantitative analyst at a top hedge fund. Use web search to find the LATEST real news, analyst ratings, earnings dates, and market data for ${ticker} RIGHT NOW (today is ${today}).

LIVE MARKET DATA (from Polygon.io): ${quoteStr}
${extraContext ? `Additional user context: ${extraContext}` : ""}

INSTRUCTIONS:
1. Search for "${ticker} stock news today", "${ticker} earnings date 2026", "${ticker} analyst price target", "${ticker} options IV"
2. Use what you find to build a REAL, CURRENT analysis — not generic boilerplate
3. Your prediction must reflect actual current market conditions

Respond ONLY with this exact JSON structure (no markdown, no backticks, no commentary outside JSON):
{
  "ticker": "${ticker}",
  "companyName": "actual full company name",
  "sector": "actual sector",
  "signal": "BULLISH" or "BEARISH" or "NEUTRAL",
  "confidence": integer 0-100,
  "priceTarget": "e.g. $145–$162",
  "timeframe": "e.g. 2–4 weeks",
  "expectedMove": "e.g. +8.5%",
  "summary": "2-sentence thesis grounded in CURRENT real events",
  "catalysts": ["catalyst 1", "catalyst 2", "catalyst 3"],
  "risks": ["risk 1", "risk 2"],
  "technicals": {
    "trend": "UPTREND" or "DOWNTREND" or "SIDEWAYS",
    "momentum": "STRONG" or "MODERATE" or "WEAK",
    "volatility": "HIGH" or "MEDIUM" or "LOW",
    "ivPercentile": integer 0-100
  },
  "earningsSetup": {
    "daysToEarnings": integer or null,
    "nextEarningsDate": "e.g. Jun 25, 2026" or null,
    "expectedEarningsMove": "e.g. ±6.2%" or null,
    "historicalAvgMove": "e.g. ±5.8%" or null,
    "setup": "FAVORABLE" or "UNFAVORABLE" or "NEUTRAL" or null
  },
  "sectorMomentum": {
    "score": integer 0-10,
    "vsSpY": "OUTPERFORMING" or "UNDERPERFORMING" or "IN-LINE",
    "institutionalFlow": "ACCUMULATING" or "DISTRIBUTING" or "NEUTRAL"
  },
  "analystConsensus": {
    "rating": "BUY" or "HOLD" or "SELL",
    "avgTarget": "e.g. $156.00",
    "numAnalysts": integer
  },
  "newsHeadlines": [
    { "headline": "real recent headline", "source": "source name", "sentiment": "POSITIVE" or "NEGATIVE" or "NEUTRAL", "hoursAgo": integer }
  ],
  "keyStats": {
    "marketCap": "from live data",
    "volume": "from live data",
    "high52w": "from search or live data",
    "low52w": "from search or live data"
  }
}`;
}

export async function POST(req: NextRequest) {
  const { ticker, extraContext = "" } = await req.json();
  const clean = (ticker as string).trim().toUpperCase();

  if (!clean || !/^[A-Z]{1,10}$/.test(clean)) {
    return new Response(
      `data: ${JSON.stringify({ t: "e", v: "Invalid ticker" })}\n\n`,
      { status: 400, headers: { "Content-Type": "text/event-stream" } },
    );
  }

  // Fetch live Polygon data in parallel
  const [snapResult, detailsResult, rangeResult, optsResult] = await Promise.allSettled([
    getSnapshot(clean),
    getTickerDetails(clean),
    get52WeekRange(clean),
    getOptionsSnapshot(clean),
  ]);

  const quote   = snapResult.status    === "fulfilled" ? snapResult.value    : null;
  const details = detailsResult.status === "fulfilled" ? detailsResult.value : null;
  const range52 = rangeResult.status   === "fulfilled" ? rangeResult.value   : null;
  const opts    = optsResult.status    === "fulfilled" ? optsResult.value    : [];
  const ivPct   = computeIVPercentile(opts);

  const name   = details?.name ?? clean;
  const mktCap = details?.market_cap ?? quote?.marketCap ?? 0;

  const quoteStr = quote
    ? [
        `Name: ${name}`,
        `Price: $${quote.price.toFixed(2)}`,
        `Change: ${quote.changePct >= 0 ? "+" : ""}${quote.changePct.toFixed(2)}%`,
        `Volume: ${fmtVol(quote.volume)}`,
        `Market Cap: ${fmtMktCap(mktCap)}`,
        `Day High: $${quote.high.toFixed(2)}`,
        `Day Low: $${quote.low.toFixed(2)}`,
        range52 ? `52W High: $${range52.high52w.toFixed(2)}` : "",
        range52 ? `52W Low: $${range52.low52w.toFixed(2)}`  : "",
        `IV Percentile (computed): ${ivPct}%`,
      ].filter(Boolean).join(" | ")
    : "Live price data unavailable — use web search for current price";

  const today  = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const prompt = buildPrompt(clean, quoteStr, extraContext, today);

  // Payload to merge into final result
  const livePayload = quote
    ? {
        livePrice:    quote.price.toFixed(2),
        liveChangePct: quote.changePct.toFixed(2),
        liveChange:   quote.change.toFixed(2),
        liveVolume:   fmtVol(quote.volume),
        liveMktCap:   fmtMktCap(mktCap),
      }
    : {};

  const encoder = new TextEncoder();
  const stream  = new TransformStream<Uint8Array, Uint8Array>();
  const writer  = stream.writable.getWriter();

  (async () => {
    try {
      const msgStream = anthropic.messages.stream({
        model:      "claude-sonnet-4-6",
        max_tokens: 2000,
        tools:      [{ type: "web_search_20250305", name: "web_search" }] as never,
        messages:   [{ role: "user", content: prompt }],
      });

      // Stream text chunks as they arrive
      msgStream.on("text", (text) => {
        void writer.write(encoder.encode(
          `data: ${JSON.stringify({ t: "c", v: text })}\n\n`,
        ));
      });

      await msgStream.finalMessage();

      // Signal completion with live payload
      await writer.write(encoder.encode(
        `data: ${JSON.stringify({ t: "d", payload: livePayload })}\n\n`,
      ));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Analysis failed";
      await writer.write(encoder.encode(
        `data: ${JSON.stringify({ t: "e", v: msg })}\n\n`,
      ));
    } finally {
      await writer.close();
    }
  })();

  return new Response(stream.readable, {
    headers: {
      "Content-Type":  "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection":    "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
