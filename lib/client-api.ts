"use client";

import type { Analysis, Quote, OHLCBar, ChartRange, ScreenResult } from "./types";

// ─── Browser → API helpers ─────────────────────────────────────────────────────

export async function fetchQuotes(tickers: string[]): Promise<Quote[]> {
  if (!tickers.length) return [];
  const res = await fetch(`/api/quote?tickers=${tickers.join(",")}`);
  const data = await res.json();
  return data.quotes || [];
}

export async function fetchChart(ticker: string, range: ChartRange): Promise<OHLCBar[]> {
  const res = await fetch(`/api/chart?ticker=${ticker}&range=${range}`);
  const data = await res.json();
  return data.bars || [];
}

type StreamEvent =
  | { type: "status"; message: string }
  | { type: "delta"; text: string }
  | { type: "result"; analysis?: Analysis; results?: ScreenResult[]; remaining?: number }
  | { type: "limit"; message: string }
  | { type: "error"; message: string };

// Reads an ndjson stream from /api/analyze or /api/screen and dispatches events.
async function consumeStream(
  res: Response,
  onEvent: (e: StreamEvent) => void
): Promise<void> {
  if (!res.body) throw new Error("No stream");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        onEvent(JSON.parse(trimmed) as StreamEvent);
      } catch {
        /* partial line — ignore */
      }
    }
  }
  if (buf.trim()) {
    try {
      onEvent(JSON.parse(buf.trim()) as StreamEvent);
    } catch {
      /* ignore */
    }
  }
}

export async function streamAnalyze(
  ticker: string,
  context: string,
  onEvent: (e: StreamEvent) => void
): Promise<void> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ticker, context }),
  });
  await consumeStream(res, onEvent);
}

export async function streamScreen(
  query: string,
  onEvent: (e: StreamEvent) => void
): Promise<void> {
  const res = await fetch("/api/screen", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  await consumeStream(res, onEvent);
}

export type { StreamEvent };
