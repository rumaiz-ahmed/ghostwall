"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { Confetti } from "@/components/Confetti";
import { Leaderboard, submitScore } from "@/components/Leaderboard";

const SECS = 30;

export default function WhackPage() {
  const { ghost } = useGhostCtx();
  const toast = useToast();
  const [state, setState] = useState<"idle" | "play" | "done">("idle");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(SECS);
  const [spot, setSpot] = useState<{ cell: number; bomb: boolean } | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const scoreRef = useRef(0);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);

  const clear = () => { timers.current.forEach(clearInterval); timers.current = []; };
  useEffect(() => clear, []);

  function start() {
    clear(); scoreRef.current = 0; setScore(0); setLeft(SECS); setState("play");
    const move = () => setSpot({ cell: Math.floor(Math.random() * 9), bomb: Math.random() < 0.2 });
    move();
    timers.current.push(setInterval(move, 750));
    timers.current.push(setInterval(() => {
      setLeft((l) => {
        if (l <= 1) { finish(); return 0; }
        return l - 1;
      });
    }, 1000));
  }

  async function finish() {
    clear(); setSpot(null); setState("done");
    const final = scoreRef.current;
    if (ghost && final > 0) {
      const err = await submitScore("whack", ghost.id, ghost.name, final);
      if (err) toast(err, "error");
      else if (best === null || final > best) toast("New personal best!", "success");
    }
  }

  function hit(cell: number) {
    if (state !== "play" || !spot || spot.cell !== cell) { return; }
    scoreRef.current = Math.max(0, scoreRef.current + (spot.bomb ? -3 : 1));
    setScore(scoreRef.current);
    setSpot(null);
  }

  return (
    <>
      <PageHeader title="Whack-a-Ghost" back="/games" />
      <div className="p-4">
        <div className="mb-3 flex justify-between text-sm text-zinc-400">
          <span>Score: <b className="text-2xl text-white">{score}</b></span>
          {best !== null && <span>Best: <b className="text-accent">{best}</b></span>}
          <span>Time: <b className="text-white">{left}s</b></span>
        </div>
        <div className="relative grid grid-cols-3 gap-3">
          {Array.from({ length: 9 }, (_, c) => (
            <button key={c} onPointerDown={() => hit(c)} className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] text-5xl select-none">
              <AnimatePresence>
                {spot?.cell === c && (
                  <motion.span key={`${c}-${spot.bomb}`} initial={{ y: 40, scale: 0.4 }} animate={{ y: 0, scale: 1 }} exit={{ scale: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 18 }}>
                    {spot.bomb ? "💣" : "👻"}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          ))}
          {state === "done" && score > 0 && <Confetti />}
        </div>
        <p className="mt-3 text-center text-xs text-zinc-500">Tap ghosts for +1. Avoid bombs: −3.</p>
        {state !== "play" && (
          <motion.button whileTap={{ scale: 0.96 }} onClick={start} className="mt-4 w-full rounded-full bg-accent py-3 text-lg font-black text-black">
            {state === "idle" ? "Start" : `You scored ${score}. Play again`}
          </motion.button>
        )}
        <Leaderboard game="whack" higherBetter unit="pts" onBest={setBest} />
      </div>
    </>
  );
}
