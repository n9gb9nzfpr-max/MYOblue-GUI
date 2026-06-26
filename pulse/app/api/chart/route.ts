import { NextRequest, NextResponse } from "next/server";
import { getChartData } from "@/lib/polygon";
import type { ChartRange } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ticker = req.nextUrl.searchParams.get("ticker");
  const range  = (req.nextUrl.searchParams.get("range") ?? "1M") as ChartRange;

  if (!ticker) return NextResponse.json({ error: "ticker required" }, { status: 400 });

  const validRanges: ChartRange[] = ["1D", "1W", "1M", "3M", "1Y"];
  if (!validRanges.includes(range)) {
    return NextResponse.json({ error: "invalid range" }, { status: 400 });
  }

  try {
    const bars = await getChartData(ticker, range);
    return NextResponse.json({ bars, ticker: ticker.toUpperCase(), range });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch chart data";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
