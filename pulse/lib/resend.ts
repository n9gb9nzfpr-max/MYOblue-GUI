import { Resend } from "resend";

export const FROM = process.env.RESEND_FROM_EMAIL ?? "alerts@pulse.app";

function getResend() {
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY not set");
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendPriceAlert(
  to: string,
  ticker: string,
  type: string,
  price: number,
  threshold: number,
) {
  const direction = type === "price_above" ? "above" : "below";
  const resend    = getResend();
  await resend.emails.send({
    from:    FROM,
    to,
    subject: `PULSE Alert: ${ticker} ${direction} $${threshold}`,
    html: `
      <div style="background:#000;color:#E8E8E8;font-family:monospace;padding:24px;border-radius:8px;">
        <h2 style="color:#00FF41;margin:0 0 12px">PULSE Alert Triggered</h2>
        <p><strong>${ticker}</strong> is now <strong style="color:#00FF41">$${price.toFixed(2)}</strong></p>
        <p>Your alert: price ${direction} $${threshold}</p>
        <hr style="border-color:#1C1C1C;margin:16px 0"/>
        <small style="color:#666">Manage alerts at pulse.app/settings</small>
      </div>
    `,
  });
}
