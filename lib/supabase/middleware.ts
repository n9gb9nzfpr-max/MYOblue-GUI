import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { config, features } from "@/lib/config";

// Refreshes the Supabase auth session on every request and keeps cookies in sync.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!features.supabase) return response;

  const supabase = createServerClient(config.supabaseUrl, config.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(toSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Touch auth so the session cookie refreshes.
  await supabase.auth.getUser();
  return response;
}
