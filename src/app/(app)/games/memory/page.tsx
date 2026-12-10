"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { Confetti } from "@/components/Confetti";
import { Leaderboard, submitScore } from "@/components/Leaderboard";

const FACES = ["👻", "🦊", "🐙", "🦄", "🐸", "🤖", "👽", "🐼"];
const deal = () => [...FACES, ...FACES].map((f, i) => ({ f, i })).sort(() => Math.random() - 0.5);

export default function MemoryPage() {
  const { ghost } = useGhostCtx();
  const toast = useToast();
  const [cards, setCards] = useState<{ f: string; i: number }[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const lock = useRef(false);

  useEffect(() => setCards(deal()), []);

  function reset() {
    setCards(deal()); setOpen([]); setMatched(new Set()); setMoves(0); setDone(false); lock.current = false;
  }

  async function flip(idx: number) {
    if (lock.current || open.includes(idx) || matched.has(cards[idx].f)) return;
    const next = [...open, idx];
    setOpen(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    lock.current = true;
    const [a, b] = next;
    if (cards[a].f === cards[b].f) {
      const m = new Set(matched).add(cards[a].f);
      setMatched(m); setOpen([]); lock.current = false;
      if (m.size === FACES.length) {
        setDone(true);
        if (ghost) {
          const err = await submitScore("memory", ghost.id, ghost.name, moves + 1);
          if (err) toast(err, "error");
          else if (best === null || moves + 1 < best) toast("New personal best!", "success");
        }
      }
    } else {
      setTimeout(() => { setOpen([]); lock.current = false; }, 750);
    }
  }

  return (
    <>
      <PageHeader title="Memory Match" back="/games" />
      <div className="p-4">
        <div className="mb-3 flex items-center justify-between text-sm text-zinc-400">
          <span>Moves: <b className="text-white">{moves}</b></span>
          {best !== null && <span>Best: <b className="text-accent">{best}</b></span>}
          <button onClick={reset} className="flex items-center gap-1 text-zinc-300 hover:text-white"><ArrowCounterClockwise size={16} /> Restart</button>
        </div>
        <div className="relative grid grid-cols-4 gap-2">
          {cards.map((c, idx) => {
            const up = open.includes(idx) || matched.has(c.f);
            return (
              <motion.button key={c.i} onClick={() => flip(idx)} whileTap={{ scale: 0.92 }}
                animate={{ rotateY: up ? 180 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className={`aspect-square rounded-2xl border text-4xl ${matched.has(c.f) ? "border-accent/60 bg-accent/10" : "border-white/15 bg-white/[0.04]"}`}
                style={{ transformStyle: "preserve-3d" }}>
                <span style={{ display: "inline-block", transform: "rotateY(180deg)", opacity: up ? 1 : 0 }}>{c.f}</span>
              </motion.button>
            );
          })}
          {done && <Confetti />}
        </div>
        {done && <p className="mt-4 text-center text-xl font-black text-accent">Cleared in {moves} moves!</p>}
        <Leaderboard game="memory" higherBetter={false} unit="moves" onBest={setBest} />
      </div>
    </>
  );
}
