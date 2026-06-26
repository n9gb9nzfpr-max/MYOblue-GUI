import { NextRequest, NextResponse } from "next/server";
import { getMultipleSnapshots, getTickerDetails } from "@/lib/polygon";
import { fmtVol, fmtMktCap } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const tickers = req.nextUrl.searchParams.get("tickers")?.split(",").filter(Boolean) ?? [];

  if (!tickers.length) {
    return NextResponse.json({ error: "tickers param required" }, { status: 400 });
  }

  try {
    const quotes = await getMultipleSnapshots(tickers);

    // Enrich with ticker details (name, market cap) in parallel
    const details = await Promise.allSettled(
      tickers.map(t => getTickerDetails(t)),
    );

    const enriched = quotes.map(q => {
      const idx  = tickers.findIndex(t => t.toUpperCase() === q.ticker);
      const det  = idx >= 0 && details[idx].status === "fulfilled" ? details[idx].value : null;
      return {
        ...q,
        name:      det?.name ?? q.name,
        marketCap: det?.market_cap ?? q.marketCap,
        fmtVolume: fmtVol(q.volume),
        fmtMktCap: fmtMktCap(det?.market_cap ?? q.marketCap),
      };
    });

    return NextResponse.json({ quotes: enriched });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch quotes";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
