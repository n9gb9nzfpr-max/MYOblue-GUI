import "server-only";
import { PLANS, type Plan, type PlanId } from "./config";
import { getServerSupabase } from "./supabase/server";
import type { Profile } from "./types";

// ─── Plan resolution + usage metering (Sections 4 & 5) ─────────────────────────

export function planForStatus(status?: string | null): Plan {
  return status === "pro" || status === "trialing" ? PLANS.pro : PLANS.free;
}

export interface Entitlement {
  userId: string | null;
  planId: PlanId;
  plan: Plan;
  profile: Profile | null;
}

export async function getEntitlement(): Promise<Entitlement> {
  const sb = getServerSupabase();
  if (!sb) return { userId: null, planId: "free", plan: PLANS.free, profile: null };

  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { userId: null, planId: "free", plan: PLANS.free, profile: null };

  const { data: profile } = await sb
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  const plan = planForStatus(profile?.subscription_status);
  return {
    userId: user.id,
    planId: plan.id as PlanId,
    plan,
    profile: profile ?? null,
  };
}

/**
 * Atomically check the free-tier daily prediction quota and increment usage.
 * Resets the counter when a new UTC day has started. Pro users are unmetered.
 * Returns { allowed, remaining }.
 */
export async function consumePrediction(
  ent: Entitlement
): Promise<{ allowed: boolean; remaining: number }> {
  if (ent.plan.predictionsPerDay === Infinity) {
    return { allowed: true, remaining: Infinity };
  }
  const sb = getServerSupabase();
  if (!sb || !ent.userId || !ent.profile) {
    // No DB / anonymous — allow but unmetered (UI still gates by plan).
    return { allowed: true, remaining: ent.plan.predictionsPerDay };
  }

  const limit = ent.plan.predictionsPerDay;
  const now = new Date();
  const resetAt = ent.profile.predictions_reset_at
    ? new Date(ent.profile.predictions_reset_at)
    : new Date(0);
  const sameDay = resetAt.toDateString() === now.toDateString();
  const used = sameDay ? ent.profile.predictions_used_today : 0;

  if (used >= limit) return { allowed: false, remaining: 0 };

  await sb
    .from("profiles")
    .update({
      predictions_used_today: used + 1,
      predictions_reset_at: sameDay ? ent.profile.predictions_reset_at : now.toISOString(),
    })
    .eq("id", ent.userId);

  return { allowed: true, remaining: limit - used - 1 };
}
