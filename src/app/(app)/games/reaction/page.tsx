"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Crown, Lightning, Trophy } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { Avatar } from "@/components/Avatar";
import { Confetti } from "@/components/Confetti";
import { getSupabase } from "@/lib/supabase";

type Phase = "idle" | "wait" | "go" | "early" | "done";
type Score = { user_id: string; display_name: string; value: number };

export default function ReactionPage() {
  const { ghost } = useGhostCtx();
  const toast = useToast();
  const [phase, setPhase] = useState<Phase>("idle");
  const [ms, setMs] = useState(0);
  const [board, setBoard] = useState<Score[]>([]);
  const [best, setBest] = useState<number | null>(null);
  const [isRecord, setIsRecord] = useState(false);
  const startRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    const { data } = await getSupabase()
      .from("scores")
      .select("user_id, display_name, value")
      .eq("game", "reaction")
      .order("value", { ascending: true })
      .limit(200);
    const seen = new Set<string>();
    const top: Score[] = [];
    ((data as Score[]) ?? []).forEach((s) => {
      if (!seen.has(s.user_id)) {
        seen.add(s.user_id);
        top.push(s);
      }
    });
    setBoard(top.slice(0, 10));
    const mine = top.find((s) => s.user_id === ghost?.id);
    setBest(mine ? mine.value : null);
  }, [ghost]);

  useEffect(() => {
    if (!ghost) return;
    load();
    const supabase = getSupabase();
    const ch = supabase
      .channel("scores-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "scores" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ghost, load]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function start() {
    setPhase("wait");
    setIsRecord(false);
    timer.current = setTimeout(() => {
      startRef.current = performance.now();
      setPhase("go");
    }, 1500 + Math.random() * 3000);
  }

  async function tap() {
    if (phase === "idle" || phase === "done" || phase === "early") return start();
    if (phase === "wait") {
      if (timer.current) clearTimeout(timer.current);
      setPhase("early");
      return;
    }
    if (phase === "go") {
      const t = Math.round(performance.now() - startRef.current);
      setMs(t);
      setPhase("done");
      if (!ghost) return;
      const record = best === null || t < best;
      setIsRecord(record);
      const { error } = await getSupabase()
        .from("scores")
        .insert({ user_id: ghost.id, display_name: ghost.name, game: "reaction", value: t });
      if (error) toast(error.message, "error");
      else if (record) toast("New personal best!", "success");
    }
  }

  const look = {
    idle: { bg: "#0a0a0a", text: "Tap to start", sub: "When it turns green, tap as fast as you can." },
    wait: { bg: "#7f1d1d", text: "Wait for green…", sub: "Don't tap yet." },
    go: { bg: "#16a34a", text: "TAP!", sub: "" },
    early: { bg: "#1e293b", text: "Too soon!", sub: "Tap to try again." },
    done: { bg: "#0a0a0a", text: `${ms} ms`, sub: "Tap to go again." },
  }[phase];

  return (
    <>
      <PageHeader title="Reaction Race" back="/games" />
      <div className="relative p-4">
        <motion.button
          onPointerDown={tap}
          animate={{ backgroundColor: look.bg }}
          transition={{ duration: 0.15 }}
          whileTap={{ scale: 0.985 }}
          className="relative flex h-72 w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/15 select-none"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={phase}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col items-center gap-2"
            >
              <Lightning size={44} weight="fill" className={phase === "go" ? "text-white" : "text-sky-400"} />
              <span className="text-5xl font-black text-white">{look.text}</span>
              {look.sub && <span className="text-zinc-300">{look.sub}</span>}
              {phase === "done" && isRecord && (
                <span className="flex items-center gap-1 font-bold text-accent">
                  <Crown size={18} weight="fill" /> New personal best
                </span>
              )}
            </motion.div>
          </AnimatePresence>
          {phase === "done" && isRecord && <Confetti />}
        </motion.button>
        {best !== null && <p className="mt-3 text-center text-sm text-zinc-400">Your best: <b className="text-accent">{best} ms</b></p>}

        <h2 className="mt-6 mb-2 flex items-center gap-2 text-lg font-black text-white">
          <Trophy size={22} weight="fill" className="text-amber-400" /> Leaderboard
        </h2>
        <div className="overflow-hidden rounded-2xl border border-white/10">
          {board.length === 0 && <p className="p-6 text-center text-zinc-500">No scores yet. Set the first one.</p>}
          <AnimatePresence initial={false}>
            {board.map((s, i) => (
              <motion.div
                key={s.user_id}
                layout
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-3 border-b border-white/10 px-4 py-2.5 last:border-b-0 ${
                  s.user_id === ghost?.id ? "bg-accent/10" : ""
                }`}
              >
                <span className={`w-6 text-center font-black ${i === 0 ? "text-amber-400" : "text-zinc-500"}`}>{i + 1}</span>
                <Avatar id={s.user_id} size={30} />
                <span className="flex-1 truncate font-semibold text-white">{s.display_name}</span>
                <span className="font-black text-accent">{s.value} ms</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
