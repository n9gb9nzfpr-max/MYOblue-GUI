import { NextRequest } from "next/server";
import { getQuotes } from "@/lib/polygon";
import { config, features } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// ─── Live price streaming (Section 2) ──────────────────────────────────────────
// Server-Sent Events to the browser. When POLYGON_WS=1 and a Polygon key is
// present, we bridge Polygon's real-time WebSocket (key stays server-side).
// Otherwise we poll the REST snapshot every few seconds. Either way the browser
// just consumes an EventSource and reconnects automatically when the connection
// is recycled (we cap lifetime under the serverless limit).

const LIFETIME_MS = 50_000;
const POLL_MS = 4_000;

export async function GET(req: NextRequest) {
  const tickers = (req.nextUrl.searchParams.get("tickers") || "")
    .split(",")
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 25);

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed) return;
        controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      send("open", { tickers, mode: wsEnabled() ? "websocket" : "poll" });

      const stop = (cb: () => void) => {
        closed = true;
        try {
          cb();
        } catch {
          /* noop */
        }
        try {
          controller.close();
        } catch {
          /* noop */
        }
      };

      // ── WebSocket bridge ──────────────────────────────────────────────────
      if (wsEnabled() && tickers.length) {
        const ws = new WebSocket("wss://socket.polygon.io/stocks");
        ws.addEventListener("open", () => {
          ws.send(JSON.stringify({ action: "auth", params: config.polygonKey }));
          ws.send(JSON.stringify({ action: "subscribe", params: tickers.map((t) => `A.${t}`).join(",") }));
        });
        ws.addEventListener("message", (ev) => {
          try {
            const msgs = JSON.parse(String(ev.data));
            for (const m of msgs) {
              if (m.ev === "A" && m.sym) {
                send("tick", { ticker: m.sym, price: Number(m.c).toFixed(2), volume: m.av });
              }
            }
          } catch {
            /* ignore malformed frames */
          }
        });
        ws.addEventListener("error", () => fallbackPoll());
        const t = setTimeout(() => stop(() => ws.close()), LIFETIME_MS);
        req.signal.addEventListener("abort", () => {
          clearTimeout(t);
          stop(() => ws.close());
        });
        return;
      }

      // ── Polling fallback (also the default) ───────────────────────────────
      fallbackPoll();

      async function fallbackPoll() {
        const tick = async () => {
          if (closed) return;
          const quotes = await getQuotes(tickers);
          quotes.forEach((q) =>
            send("tick", { ticker: q.ticker, price: q.price, changePct: q.changePct, volume: q.volume })
          );
        };
        await tick();
        const interval = setInterval(tick, POLL_MS);
        const t = setTimeout(() => {
          clearInterval(interval);
          stop(() => {});
        }, LIFETIME_MS);
        req.signal.addEventListener("abort", () => {
          clearInterval(interval);
          clearTimeout(t);
          stop(() => {});
        });
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

function wsEnabled(): boolean {
  return features.polygon && process.env.POLYGON_WS === "1";
}
