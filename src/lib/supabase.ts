import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/env";

// Singleton in the browser; used from client components only.
export function getSupabase() {
  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
