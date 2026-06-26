// ─── Runtime configuration & feature flags ─────────────────────────────────────
// Every external integration degrades gracefully when its key is absent, so the
// app boots and renders even with an empty .env (useful for local dev / preview).

export const config = {
  polygonKey: process.env.POLYGON_API_KEY || "",
  anthropicKey: process.env.ANTHROPIC_API_KEY || "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY || "",
  stripeSecret: process.env.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
  stripeProPriceId: process.env.STRIPE_PRO_PRICE_ID || "",
  resendKey: process.env.RESEND_API_KEY || "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  cronSecret: process.env.CRON_SECRET || "",
} as const;

export const features = {
  polygon: Boolean(config.polygonKey),
  ai: Boolean(config.anthropicKey),
  supabase: Boolean(config.supabaseUrl && config.supabaseAnonKey),
  stripe: Boolean(config.stripeSecret && config.stripeProPriceId),
  email: Boolean(config.resendKey),
} as const;

// ─── Plan tiers / paywall limits (Section 5) ───────────────────────────────────
export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    predictionsPerDay: 3,
    watchlistLimit: 5,
    screener: false,
    streaming: false,
    history: false,
    alerts: false,
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 19,
    predictionsPerDay: Infinity,
    watchlistLimit: Infinity,
    screener: true,
    streaming: true,
    history: true,
    alerts: true,
  },
} as const;

export type PlanId = keyof typeof PLANS;
export type Plan = (typeof PLANS)[PlanId];
