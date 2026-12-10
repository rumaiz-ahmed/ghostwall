"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { randomGhostName } from "@/lib/names";

export type Ghost = { id: string; name: string; avatar: string; bio: string; onboarded: boolean };
export type ProfilePatch = { name?: string; avatar?: string; bio?: string; onboarded?: boolean };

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
          .select("display_name, avatar, bio, onboarded")
          .eq("id", user.id)
          .maybeSingle();

        let g: Ghost;
        if (existing) {
          g = {
            id: user.id,
            name: existing.display_name,
            avatar: existing.avatar ?? "👻",
            bio: existing.bio ?? "",
            onboarded: !!existing.onboarded,
          };
        } else {
          // temporary random identity; the onboarding screen lets them make it their own
          g = { id: user.id, name: randomGhostName(), avatar: "👻", bio: "", onboarded: false };
          const { error } = await supabase
            .from("profiles")
            .upsert({ id: g.id, display_name: g.name, avatar: g.avatar, onboarded: false });
          if (error) throw error;
        }
        if (!cancelled) setGhost(g);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Sign-in failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveProfile = useCallback(async (patch: ProfilePatch) => {
    const { data: { user } } = await getSupabase().auth.getUser();
    if (!user) return "Not signed in";
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.display_name = patch.name;
    if (patch.avatar !== undefined) row.avatar = patch.avatar;
    if (patch.bio !== undefined) row.bio = patch.bio;
    if (patch.onboarded !== undefined) row.onboarded = patch.onboarded;
    const { error } = await getSupabase().from("profiles").update(row).eq("id", user.id);
    if (error) return error.message;
    setGhost((g) =>
      g
        ? {
            ...g,
            name: patch.name ?? g.name,
            avatar: patch.avatar ?? g.avatar,
            bio: patch.bio ?? g.bio,
            onboarded: patch.onboarded ?? g.onboarded,
          }
        : g,
    );
    return null;
  }, []);

  const setAvatar = useCallback((avatar: string) => saveProfile({ avatar }).then(() => {}), [saveProfile]);

  return { ghost, error, setAvatar, saveProfile };
}
