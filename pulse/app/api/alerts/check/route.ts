import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getMultipleSnapshots } from "@/lib/polygon";
import { sendPriceAlert } from "@/lib/resend";

// Called by Vercel Cron every 5 minutes
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();

  const { data: activeAlerts } = await supabase
    .from("alerts")
    .select("*, profiles(email)")
    .eq("is_active", true)
    .is("triggered_at", null);

  if (!activeAlerts?.length) return NextResponse.json({ checked: 0 });

  const uniqueTickers = Array.from(new Set(activeAlerts.map((a: { ticker: string }) => a.ticker)));
  const quotes = await getMultipleSnapshots(uniqueTickers);
  const priceMap = Object.fromEntries(quotes.map(q => [q.ticker, q.price]));

  const triggered: string[] = [];

  for (const alert of activeAlerts) {
    const price = priceMap[alert.ticker];
    if (price == null) continue;

    const fired =
      (alert.type === "price_above" && price >= alert.threshold) ||
      (alert.type === "price_below" && price <= alert.threshold);

    if (fired) {
      await supabase
        .from("alerts")
        .update({ is_active: false, triggered_at: new Date().toISOString() })
        .eq("id", alert.id);

      const email = (alert.profiles as { email: string } | null)?.email;
      if (email) {
        await sendPriceAlert(email, alert.ticker, alert.type, price, alert.threshold);
      }
      triggered.push(alert.id);
    }
  }

  return NextResponse.json({ checked: activeAlerts.length, triggered: triggered.length });
}
