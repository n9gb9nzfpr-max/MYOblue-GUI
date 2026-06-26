import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { config, features } from "./config";
import { fmtVol, fmtMktCap } from "./format";
import type { Quote } from "./types";

// ─── AI Prediction Engine (Section 3) ──────────────────────────────────────────
// Server-side only. Wraps the Anthropic Messages API with the web_search tool so
// predictions are grounded in live news + the real Polygon market data we pass in.

const MODEL = "claude-sonnet-4-6";
// web_search_20260209 (dynamic filtering) is supported on Sonnet 4.6.
const WEB_SEARCH_TOOL = { type: "web_search_20260209", name: "web_search" } as const;

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!_client) _client = new Anthropic({ apiKey: config.anthropicKey });
  return _client;
}

function today(): string {
  return new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function buildAnalyzePrompt(ticker: string, quote: Quote | null, extra = ""): string {
  const quoteStr = quote
    ? `Current price: $${quote.price} | Change: ${quote.changePct}% | Volume: ${fmtVol(quote.volume)} | Market Cap: ${fmtMktCap(quote.marketCap)} | Day High: $${quote.high} | Day Low: $${quote.low}`
    : "Live price data unavailable";

  return `You are a senior quantitative analyst at a top hedge fund. Use web search to find the LATEST real news, analyst ratings, earnings dates, and market data for ${ticker} RIGHT NOW (today is ${today()}).

LIVE MARKET DATA (from Polygon.io): ${quoteStr}
${extra ? `Additional user context: ${extra}` : ""}

INSTRUCTIONS:
1. Search for "${ticker} stock news today", "${ticker} earnings date", "${ticker} analyst price target", "${ticker} options IV"
2. Use what you find to build a REAL, CURRENT analysis — not generic boilerplate
3. Your prediction must reflect actual current market conditions

Respond ONLY with this exact JSON structure (no markdown, no backticks, no commentary outside the JSON):
{
  "ticker": "${ticker.toUpperCase()}",
  "companyName": "actual full company name",
  "sector": "actual sector",
  "signal": "BULLISH" or "BEARISH" or "NEUTRAL",
  "confidence": integer 0-100,
  "priceTarget": "e.g. $145-$162 (based on real analyst targets if available)",
  "timeframe": "e.g. 2-4 weeks",
  "expectedMove": "e.g. +8.5% (statistically derived)",
  "summary": "2-sentence thesis grounded in CURRENT real events happening right now",
  "catalysts": ["real specific catalyst 1", "real specific catalyst 2", "real specific catalyst 3"],
  "risks": ["real specific risk 1", "real specific risk 2"],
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
    { "headline": "real recent headline", "source": "source", "sentiment": "POSITIVE" or "NEGATIVE" or "NEUTRAL", "hoursAgo": integer }
  ],
  "keyStats": {
    "marketCap": "${fmtMktCap(quote?.marketCap)}",
    "volume": "${fmtVol(quote?.volume)}",
    "high52w": "from search",
    "low52w": "from search"
  }
}`;
}

export function buildScreenPrompt(query: string): string {
  return `You are a stock screener at a quant fund. Use web search to find real stocks matching: "${query}" as of today ${today()}.

Search for actual stocks that match these criteria RIGHT NOW. Use real data.

Respond ONLY with a JSON array (no markdown, no backticks):
[{
  "ticker": "REAL_TICKER",
  "name": "Real Company Name",
  "price": "current price e.g. $124.50",
  "changePct": number (today's % change),
  "signal": "BULLISH" or "BEARISH" or "NEUTRAL",
  "confidence": integer 0-100,
  "reason": "specific real reason this matches criteria",
  "expectedMove": "e.g. +12% over 3 weeks",
  "catalyst": "specific upcoming catalyst"
}]`;
}

/**
 * Stream a Claude completion that uses web search. Yields text deltas as they
 * arrive (so the UI can show progress) and returns the full concatenated text.
 */
export async function* streamClaude(prompt: string): AsyncGenerator<string, string, void> {
  if (!features.ai) {
    throw new Error("AI engine not configured (missing ANTHROPIC_API_KEY)");
  }
  const stream = client().messages.stream({
    model: MODEL,
    max_tokens: 2000,
    tools: [WEB_SEARCH_TOOL as never],
    messages: [{ role: "user", content: prompt }],
  });

  let full = "";
  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      full += event.delta.text;
      yield event.delta.text;
    }
  }
  await stream.done();
  return full;
}

// ─── Robust JSON extraction from a model response ──────────────────────────────
export function extractJson<T>(text: string): T {
  const clean = text.replace(/```json|```/g, "").trim();
  const obj = clean.match(/\{[\s\S]*\}/);
  const arr = clean.match(/\[[\s\S]*\]/);
  const candidate = obj && arr ? (obj.index! < arr.index! ? obj[0] : arr[0]) : obj?.[0] || arr?.[0];
  if (!candidate) throw new Error("No JSON found in model response");
  return JSON.parse(candidate) as T;
}
