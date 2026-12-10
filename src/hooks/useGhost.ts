"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { randomGhostName } from "@/lib/names";

export type Ghost = { id: string; name: string };

// Ensures an (anonymous) session exists and the user has a profile.
export function useGhost() {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = getSupabase();
      try {
        let { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          const { data, error } = await supabase.auth.signInAnonymously();
          if (error) throw error;
          session = data.session;
        }
        const user = session?.user;
        if (!user) throw new Error("No session");

        const { data: existing } = await supabase
          .from("profiles")
          .select("display_name")
          .eq("id", user.id)
          .maybeSingle();

        let name = existing?.display_name as string | undefined;
        if (!name) {
          name = randomGhostName();
          const { error } = await supabase
            .from("profiles")
            .upsert({ id: user.id, display_name: name });
          if (error) throw error;
        }
        if (!cancelled) setGhost({ id: user.id, name });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Sign-in failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { ghost, error };
}
