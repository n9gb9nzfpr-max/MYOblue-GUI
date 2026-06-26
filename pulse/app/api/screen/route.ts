import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { extractJSONArray } from "@/lib/utils";

export const dynamic    = "force-dynamic";
export const maxDuration = 60;

const anthropic = new Anthropic({
  apiKey:         process.env.ANTHROPIC_API_KEY!,
  defaultHeaders: { "anthropic-beta": "web-search-2025-03-05" },
});

export async function POST(req: NextRequest) {
  const { query } = await req.json();
  if (!query?.trim()) {
    return Response.json({ error: "query required" }, { status: 400 });
  }

  const today  = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const prompt = `You are a stock screener at a quantitative hedge fund. Use web search to find real stocks matching: "${query}" as of today ${today}.

Search for actual stocks that match these criteria RIGHT NOW using real data.

Respond ONLY with a JSON array (no markdown, no backticks):
[{
  "ticker": "REAL_TICKER",
  "name": "Real Company Name",
  "price": "$124.50",
  "changePct": 2.5,
  "signal": "BULLISH",
  "confidence": 75,
  "reason": "Specific real reason this matches criteria",
  "expectedMove": "+12% over 3 weeks",
  "catalyst": "Specific upcoming catalyst"
}]

Return 4–8 stocks. Only include stocks you found evidence for via web search.`;

  try {
    const msg = await anthropic.messages.create({
      model:      "claude-sonnet-4-6",
      max_tokens: 1500,
      tools:      [{ type: "web_search_20250305", name: "web_search" }] as never,
      messages:   [{ role: "user", content: prompt }],
    });

    const text = (msg.content ?? [])
      .filter(b => b.type === "text")
      .map(b => (b as { text: string }).text)
      .join("");

    const results = extractJSONArray(text);
    if (!results) return Response.json({ results: [] });

    return Response.json({ results });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Screen failed";
    return Response.json({ error: msg }, { status: 500 });
  }
}
