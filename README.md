# DIVINE — AI Stock Prediction

A production, deploy-ready Next.js 14 app that turns the original single-file
"PULSE" prototype into a full product: real-time market data, an AI prediction
engine grounded in live data + web search, user accounts, a Stripe paywall, and
email alerts.

Black / green / red terminal aesthetic, fully responsive (mobile + desktop).

---

## Stack

| Concern | Tech |
|---|---|
| Framework | Next.js 14 (App Router) + TypeScript + Tailwind |
| Market data | Polygon.io REST + WebSocket (Yahoo fallback when no key) |
| Charts | Recharts (1D / 1W / 1M / 3M / 1Y real OHLC) |
| AI engine | Anthropic Claude (`claude-sonnet-4-6`) + `web_search` tool, streamed |
| Auth / DB | Supabase (email + Google OAuth, Row-Level Security) |
| Billing | Stripe Checkout + Customer Portal + webhooks |
| Email | Resend (alert notifications) |
| Cron | Vercel Cron (`/api/cron/check-alerts`, every 15 min) |

**Graceful degradation:** every integration is optional. With an empty `.env`
the app still boots and renders live quotes/charts via the Yahoo fallback — keys
unlock the corresponding feature.

---

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in the keys you have
npm run dev                  # http://localhost:3000
```

`npm run build` and `npm run dev` both pass with zero keys.

---

## Environment variables

See `.env.example`. Summary:

| Var | Enables |
|---|---|
| `POLYGON_API_KEY` | Real-time quotes, OHLCV, options IV, 52-week range |
| `POLYGON_WS` | Set to `1` to use the Polygon WebSocket bridge for live streaming |
| `ANTHROPIC_API_KEY` | AI predictions & screener |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth, watchlist, history, alerts |
| `SUPABASE_SERVICE_KEY` | Stripe webhook + cron (server-only, bypasses RLS) |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_PRO_PRICE_ID` | Paywall |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe.js on the client |
| `RESEND_API_KEY` | Email alerts |
| `CRON_SECRET` | Authorizes the Vercel Cron alert checker |
| `NEXT_PUBLIC_APP_URL` | Stripe redirects / OAuth callbacks |

---

## Database setup (Supabase)

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates
   `profiles`, `watchlist`, `predictions`, `positions`, `alerts`, a signup
   trigger that auto-provisions a profile, and **Row-Level Security** so each
   user can only read/write their own rows.
3. Enable the **Google** provider under Authentication → Providers for OAuth.

---

## Stripe setup

1. Create a Product → recurring **$19/month** Price; put its id in `STRIPE_PRO_PRICE_ID`.
2. Add a webhook endpoint → `https://<your-app>/api/stripe/webhook` listening for
   `checkout.session.completed` and `customer.subscription.*`; put the signing
   secret in `STRIPE_WEBHOOK_SECRET`.

### Plans

| | Free | Pro ($19/mo) |
|---|---|---|
| AI predictions / day | 3 | Unlimited |
| Watchlist | 5 tickers | Unlimited |
| Screener | — | ✅ |
| Real-time streaming | — | ✅ |
| Prediction history | — | ✅ |
| Price & signal alerts | — | ✅ |

---

## Routes

| Page | What |
|---|---|
| `/` | Home — market overview (SPY/QQQ/VIX) + live watchlist |
| `/predict` · `/predict/[ticker]` | Full analysis: chart, streamed AI prediction, news sentiment |
| `/screener` | AI screener (Pro) |
| `/portfolio` | Positions, live P&L, AI signal accuracy |
| `/settings` | Subscription, alerts, watchlist |
| `/login` | Email + Google auth |

| API | What |
|---|---|
| `GET /api/quote` · `GET /api/chart` | Polygon quotes / OHLC bars |
| `GET /api/stream` | SSE live prices (Polygon WS bridge or polling) |
| `POST /api/analyze` · `POST /api/screen` | Streamed Claude predictions (ndjson) |
| `GET/POST/DELETE /api/watchlist` · `/api/positions` · `/api/alerts` | User data (RLS) |
| `GET /api/predictions` | Prediction history (Pro) |
| `POST /api/stripe/checkout` · `/api/stripe/portal` · `/api/stripe/webhook` | Billing |
| `GET /api/cron/check-alerts` | Cron alert checker (Resend email) |

---

## Deploy to Vercel

1. Import the repo into Vercel.
2. Add the environment variables above in the project settings.
3. Deploy. `vercel.json` wires the cron job (`/api/cron/check-alerts`, every 15
   min) and per-function timeouts automatically.

---

> The original MYOblue EMG GUI (`MYOblue_GUI.py`) and its MIT `LICENSE` remain in
> the repository root and are unaffected by this app.
