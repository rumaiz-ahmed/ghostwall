"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export type Standing = {
  user_id: string;
  display_name: string;
  avatar: string;
  bio: string;
  score: number;
  posts: number;
  replies: number;
  likes_received: number;
  replies_received: number;
};

export function useLeaderboard(hours: number, lim: number, ready = true) {
  const [rows, setRows] = useState<Standing[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const since = new Date(Date.now() - hours * 3600 * 1000).toISOString();
    const { data } = await getSupabase().rpc("ghost_leaderboard", { since, lim });
    setRows(((data as Standing[]) ?? []).map((r) => ({ ...r, score: Number(r.score) })));
    setLoaded(true);
  }, [hours, lim]);

  useEffect(() => {
    if (!ready) return;
    load();
    const supabase = getSupabase();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const bump = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(load, 700);
    };
    const ch = supabase
      .channel(`leaderboard-${hours}-${lim}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, bump)
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(ch);
    };
  }, [ready, load, hours, lim]);

  return { rows, loaded };
}
