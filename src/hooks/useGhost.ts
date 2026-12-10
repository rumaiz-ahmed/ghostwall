"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { randomGhostName } from "@/lib/names";

export type Ghost = { id: string; name: string; avatar: string };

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
          .select("display_name, avatar")
          .eq("id", user.id)
          .maybeSingle();

        let name = existing?.display_name as string | undefined;
        let avatar = (existing?.avatar as string | undefined) ?? "👻";
        if (!name) {
          name = randomGhostName();
          const { error } = await supabase
            .from("profiles")
            .upsert({ id: user.id, display_name: name, avatar });
          if (error) throw error;
        }
        if (!cancelled) setGhost({ id: user.id, name, avatar });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Sign-in failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setAvatar = useCallback(async (avatar: string) => {
    setGhost((g) => (g ? { ...g, avatar } : g));
    const { data: { user } } = await getSupabase().auth.getUser();
    if (user) await getSupabase().from("profiles").update({ avatar }).eq("id", user.id);
  }, []);

  return { ghost, error, setAvatar };
}
