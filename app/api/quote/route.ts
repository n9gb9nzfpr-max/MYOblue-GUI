import { NextRequest, NextResponse } from "next/server";
import { getQuotes } from "@/lib/polygon";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const tickers = (req.nextUrl.searchParams.get("tickers") || "")
    .split(",")
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 25);
  if (!tickers.length) return NextResponse.json({ quotes: [] });
  const quotes = await getQuotes(tickers);
  return NextResponse.json({ quotes });
}
