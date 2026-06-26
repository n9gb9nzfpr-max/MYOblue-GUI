import "server-only";
import Stripe from "stripe";
import { config, features } from "./config";

// ─── Stripe server client (Section 5) ──────────────────────────────────────────
let _stripe: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!features.stripe) return null;
  if (!_stripe) {
    _stripe = new Stripe(config.stripeSecret, { apiVersion: "2025-02-24.acacia" });
  }
  return _stripe;
}
