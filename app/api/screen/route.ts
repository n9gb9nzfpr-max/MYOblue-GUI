import { NextRequest } from "next/server";
import { buildScreenPrompt, streamClaude, extractJson } from "@/lib/claude";
import { getEntitlement } from "@/lib/entitlements";
import { features } from "@/lib/config";
import type { ScreenResult } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function sse(obj: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(obj) + "\n");
}

export async function POST(req: NextRequest) {
  const { query = "" } = await req.json().catch(() => ({ query: "" }));
  const q = String(query).trim();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(sse(o));
      try {
        if (!q) {
          send({ type: "error", message: "Describe what you're looking for." });
          return controller.close();
        }
        if (!features.ai) {
          send({ type: "error", message: "AI engine not configured (ANTHROPIC_API_KEY)." });
          return controller.close();
        }
        // Screener is a Pro feature.
        const ent = await getEntitlement();
        if (!ent.plan.screener) {
          send({
            type: "limit",
            message: "The AI screener is a Pro feature. Upgrade to unlock live screening.",
          });
          return controller.close();
        }

        send({ type: "status", message: "Scanning the market…" });
        let full = "";
        const gen = streamClaude(buildScreenPrompt(q));
        let next = await gen.next();
        while (!next.done) {
          full += next.value;
          send({ type: "delta", text: next.value });
          next = await gen.next();
        }
        const results = extractJson<ScreenResult[]>(full);
        send({ type: "result", results });
        controller.close();
      } catch (e) {
        send({
          type: "error",
          message: e instanceof Error ? e.message : "Screen failed. Try again.",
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
