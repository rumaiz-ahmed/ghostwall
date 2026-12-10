"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Trophy } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";

type Score = { user_id: string; display_name: string; value: number };

// Best score per ghost for a solo game. `refreshKey` bumps a reload after you submit.
export function Leaderboard({ game, higherBetter, unit, onBest }: {
  game: string; higherBetter: boolean; unit: string; onBest?: (best: number | null) => void;
}) {
  const { ghost } = useGhostCtx();
  const [board, setBoard] = useState<Score[]>([]);

  const load = useCallback(async () => {
    const { data } = await getSupabase()
      .from("scores")
      .select("user_id, display_name, value")
      .eq("game", game)
      .order("value", { ascending: !higherBetter })
      .limit(200);
    const seen = new Set<string>();
    const top: Score[] = [];
    ((data as Score[]) ?? []).forEach((s) => {
      if (!seen.has(s.user_id)) { seen.add(s.user_id); top.push(s); }
    });
    setBoard(top.slice(0, 10));
    onBest?.(top.find((s) => s.user_id === ghost?.id)?.value ?? null);
  }, [game, higherBetter, ghost, onBest]);

  useEffect(() => {
    if (!ghost) return;
    load();
    const supabase = getSupabase();
    const ch = supabase
      .channel(`scores-${game}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "scores", filter: `game=eq.${game}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [ghost, game, load]);

  return (
    <>
      <h2 className="mt-6 mb-2 flex items-center gap-2 text-lg font-black text-white">
        <Trophy size={22} weight="fill" className="text-amber-400" /> Leaderboard
      </h2>
      <div className="overflow-hidden rounded-2xl border border-white/10">
        {board.length === 0 && <p className="p-6 text-center text-zinc-500">No scores yet. Set the first one.</p>}
        <AnimatePresence initial={false}>
          {board.map((s, i) => (
            <motion.div key={s.user_id} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
              className={`flex items-center gap-3 border-b border-white/10 px-4 py-2.5 last:border-b-0 ${s.user_id === ghost?.id ? "bg-accent/10" : ""}`}>
              <span className={`w-6 text-center font-black ${i === 0 ? "text-amber-400" : "text-zinc-500"}`}>{i + 1}</span>
              <Avatar id={s.user_id} size={30} />
              <span className="flex-1 truncate font-semibold text-white">{s.display_name}</span>
              <span className="font-black text-accent">{s.value} {unit}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

// Inserts a score; returns an error message or null.
export async function submitScore(game: string, userId: string, name: string, value: number) {
  if (value <= 0) return null;
  const { error } = await getSupabase().from("scores").insert({ user_id: userId, display_name: name, game, value });
  return error ? error.message : null;
}
