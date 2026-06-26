import { NextRequest } from "next/server";
import { getQuote, get52Week, getIvPercentile } from "@/lib/polygon";
import { buildAnalyzePrompt, streamClaude, extractJson } from "@/lib/claude";
import { fmtVol, fmtMktCap } from "@/lib/format";
import { getEntitlement, consumePrediction } from "@/lib/entitlements";
import { getServerSupabase } from "@/lib/supabase/server";
import { features } from "@/lib/config";
import type { Analysis } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function sse(obj: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(obj) + "\n");
}

export async function POST(req: NextRequest) {
  const { ticker, context = "" } = await req.json().catch(() => ({ ticker: "" }));
  const clean = String(ticker || "").trim().toUpperCase();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(sse(o));
      try {
        if (!clean) {
          send({ type: "error", message: "No ticker provided." });
          return controller.close();
        }
        if (!features.ai) {
          send({
            type: "error",
            message: "AI engine not configured. Set ANTHROPIC_API_KEY to enable predictions.",
          });
          return controller.close();
        }

        // Paywall: free tier = 3 predictions/day.
        const ent = await getEntitlement();
        const quota = await consumePrediction(ent);
        if (!quota.allowed) {
          send({
            type: "limit",
            message: "Daily prediction limit reached. Upgrade to Pro for unlimited predictions.",
          });
          return controller.close();
        }

        send({ type: "status", message: "Fetching live market data…" });
        const quote = await getQuote(clean);

        send({ type: "status", message: "Searching news, analyst ratings & options flow…" });
        const prompt = buildAnalyzePrompt(clean, quote, context);

        let full = "";
        const gen = streamClaude(prompt);
        let next = await gen.next();
        while (!next.done) {
          full += next.value;
          send({ type: "delta", text: next.value });
          next = await gen.next();
        }

        const analysis = extractJson<Analysis>(full);

        // Merge real Polygon numbers over the model's guesses.
        const [range52, iv] = await Promise.all([get52Week(clean), getIvPercentile(clean)]);
        if (quote) {
          analysis.livePrice = quote.price;
          analysis.liveChangePct = quote.changePct;
          analysis.liveChange = quote.change;
          analysis.liveVolume = fmtVol(quote.volume);
          analysis.liveMktCap = fmtMktCap(quote.marketCap);
          analysis.keyStats = {
            ...analysis.keyStats,
            volume: fmtVol(quote.volume),
            marketCap: fmtMktCap(quote.marketCap),
            high52w: range52.high52w || analysis.keyStats?.high52w,
            low52w: range52.low52w || analysis.keyStats?.low52w,
          };
        }
        if (iv != null && analysis.technicals) analysis.technicals.ivPercentile = iv;

        // Persist to history for logged-in users (RLS scopes to their own rows).
        const sb = getServerSupabase();
        if (sb && ent.userId) {
          await sb.from("predictions").insert({
            user_id: ent.userId,
            ticker: clean,
            signal: analysis.signal,
            confidence: analysis.confidence,
            price_target: analysis.priceTarget ?? null,
            price_at_prediction: quote?.price ? Number(quote.price) : null,
            summary: analysis.summary ?? null,
            payload: analysis,
          });
        }

        send({ type: "result", analysis, remaining: quota.remaining });
        controller.close();
      } catch (e) {
        send({
          type: "error",
          message: e instanceof Error ? e.message : "Analysis failed. Try again.",
        });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
