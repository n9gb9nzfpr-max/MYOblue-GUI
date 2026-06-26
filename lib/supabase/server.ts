import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient as createSbClient, type SupabaseClient } from "@supabase/supabase-js";
import { config, features } from "@/lib/config";

// Per-request server client bound to the user's auth cookie (RLS-enforced).
export function getServerSupabase(): SupabaseClient | null {
  if (!features.supabase) return null;
  const cookieStore = cookies();
  return createServerClient(config.supabaseUrl, config.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        try {
          toSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // called from a Server Component — safe to ignore (middleware refreshes)
        }
      },
    },
  });
}

// Service-role client that bypasses RLS — ONLY for trusted server contexts
// (Stripe webhooks, cron jobs). Never expose to the browser.
export function getServiceSupabase(): SupabaseClient | null {
  if (!config.supabaseUrl || !config.supabaseServiceKey) return null;
  return createSbClient(config.supabaseUrl, config.supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function getUser() {
  const sb = getServerSupabase();
  if (!sb) return null;
  const {
    data: { user },
  } = await sb.auth.getUser();
  return user;
}
