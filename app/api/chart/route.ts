import { NextRequest, NextResponse } from "next/server";
import { getAggregates } from "@/lib/polygon";
import type { ChartRange } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RANGES: ChartRange[] = ["1D", "1W", "1M", "3M", "1Y"];

export async function GET(req: NextRequest) {
  const ticker = (req.nextUrl.searchParams.get("ticker") || "").toUpperCase();
  const range = (req.nextUrl.searchParams.get("range") || "1M") as ChartRange;
  if (!ticker) return NextResponse.json({ bars: [] });
  const r = RANGES.includes(range) ? range : "1M";
  const bars = await getAggregates(ticker, r);
  return NextResponse.json({ ticker, range: r, bars });
}
