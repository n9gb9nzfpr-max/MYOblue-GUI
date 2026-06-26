"use client";

import { useEffect, useRef, useState } from "react";
import { fetchQuotes } from "./client-api";
import type { Quote } from "./types";

// ─── Live quote hook ───────────────────────────────────────────────────────────
// Seeds from the REST snapshot, then subscribes to the SSE stream (/api/stream)
// for live ticks. EventSource auto-reconnects when the server recycles the
// connection. Falls back to interval polling if SSE isn't available.

export function useLiveQuotes(tickers: string[]) {
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [updatedAt, setUpdatedAt] = useState<number>(0);
  const key = tickers.join(",");

  const merge = useRef((partial: Partial<Quote> & { ticker: string }) => {
    setQuotes((prev) => ({
      ...prev,
      [partial.ticker]: { ...prev[partial.ticker], ...partial } as Quote,
    }));
    setUpdatedAt(Date.now());
  });

  // Initial + whenever the ticker set changes: seed via REST.
  useEffect(() => {
    let cancelled = false;
    if (!tickers.length) {
      setQuotes({});
      return;
    }
    fetchQuotes(tickers).then((qs) => {
      if (cancelled) return;
      const map: Record<string, Quote> = {};
      qs.forEach((q) => (map[q.ticker] = q));
      setQuotes(map);
      setUpdatedAt(Date.now());
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Live stream.
  useEffect(() => {
    if (!tickers.length) return;
    let es: EventSource | null = null;
    let poll: ReturnType<typeof setInterval> | null = null;

    try {
      es = new EventSource(`/api/stream?tickers=${key}`);
      es.addEventListener("tick", (e) => {
        try {
          const d = JSON.parse((e as MessageEvent).data);
          merge.current(d);
        } catch {
          /* ignore */
        }
      });
      es.onerror = () => {
        // EventSource reconnects on its own; if it keeps failing, poll instead.
        if (!poll) {
          poll = setInterval(async () => {
            const qs = await fetchQuotes(tickers);
            qs.forEach((q) => merge.current(q));
          }, 8000);
        }
      };
    } catch {
      poll = setInterval(async () => {
        const qs = await fetchQuotes(tickers);
        qs.forEach((q) => merge.current(q));
      }, 8000);
    }

    return () => {
      es?.close();
      if (poll) clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { quotes, list: tickers.map((t) => quotes[t]).filter(Boolean), updatedAt };
}
