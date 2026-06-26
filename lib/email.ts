import "server-only";
import { Resend } from "resend";
import { config, features } from "./config";
import { T } from "./theme";

// ─── Email alerts via Resend (Section 6) ───────────────────────────────────────
let _resend: Resend | null = null;
function resend(): Resend | null {
  if (!features.email) return null;
  if (!_resend) _resend = new Resend(config.resendKey);
  return _resend;
}

export async function sendAlertEmail(opts: {
  to: string;
  ticker: string;
  subject: string;
  body: string;
}): Promise<boolean> {
  const client = resend();
  if (!client) return false;
  const html = `
  <div style="background:${T.bg};color:${T.text};font-family:-apple-system,sans-serif;padding:24px;max-width:480px;margin:0 auto;border-radius:12px;border:1px solid ${T.border}">
    <div style="font-family:monospace;font-weight:900;font-size:20px;color:${T.green};letter-spacing:1px">DIVINE</div>
    <div style="color:${T.textSub};font-size:11px;letter-spacing:2px;text-transform:uppercase;margin-top:4px">Alert Triggered</div>
    <h2 style="font-family:monospace;margin:18px 0 6px">${opts.ticker}</h2>
    <p style="color:${T.text};font-size:14px;line-height:1.6">${opts.body}</p>
    <a href="${config.appUrl}/predict/${opts.ticker}"
       style="display:inline-block;margin-top:14px;background:${T.green};color:#000;font-weight:800;text-decoration:none;padding:10px 18px;border-radius:8px;font-family:monospace">
       View AI Prediction →
    </a>
    <p style="color:${T.muted};font-size:11px;margin-top:20px">You're receiving this because you set an alert on ${opts.ticker}. Manage alerts in Settings.</p>
  </div>`;

  try {
    await client.emails.send({
      from: "DIVINE Alerts <alerts@resend.dev>",
      to: opts.to,
      subject: opts.subject,
      html,
    });
    return true;
  } catch {
    return false;
  }
}
