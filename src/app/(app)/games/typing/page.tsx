"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { Confetti } from "@/components/Confetti";
import { Leaderboard, submitScore } from "@/components/Leaderboard";

const TEXTS = [
  "ship it now and fix it later because the demo starts in five minutes",
  "anonymous ghosts post hot takes while the projector glows in the dark",
  "tabs or spaces nobody wins but everybody keeps typing the same argument",
  "coffee fuels the build and the build fuels the hackathon until sunrise",
  "the quick brown ghost jumps over the lazy server and never looks back",
];

export default function TypingPage() {
  const { ghost } = useGhostCtx();
  const toast = useToast();
  const [text, setText] = useState(TEXTS[0]);
  const [typed, setTyped] = useState("");
  const [wpm, setWpm] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const startAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  function next() {
    setText(TEXTS[Math.floor(Math.random() * TEXTS.length)]);
    setTyped(""); setWpm(null); startAt.current = 0;
    inputRef.current?.focus();
  }

  async function onChange(v: string) {
    if (wpm !== null) return;
    if (!startAt.current) startAt.current = performance.now();
    setTyped(v);
    if (v === text) {
      const mins = (performance.now() - startAt.current) / 60000;
      const w = Math.round(text.split(" ").length / mins);
      setWpm(w);
      if (ghost) {
        const err = await submitScore("typing", ghost.id, ghost.name, w);
        if (err) toast(err, "error");
        else if (best === null || w > best) toast("New personal best!", "success");
      }
    }
  }

  return (
    <>
      <PageHeader title="Typing Sprint" back="/games" />
      <div className="relative p-4">
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 font-mono text-xl leading-relaxed">
          {text.split("").map((ch, i) => {
            const t = typed[i];
            const cls = t === undefined ? "text-zinc-500" : t === ch ? "text-accent" : "bg-rose-500/30 text-rose-300";
            return <span key={i} className={`${cls} ${i === typed.length ? "border-l-2 border-white" : ""}`}>{ch}</span>;
          })}
        </div>
        <input ref={inputRef} autoFocus value={typed} onChange={(e) => onChange(e.target.value)} disabled={wpm !== null}
          placeholder="Start typing to begin…" autoCapitalize="off" autoCorrect="off" spellCheck={false}
          className="mt-4 w-full rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 font-mono text-white outline-none focus:border-accent" />
        {wpm !== null && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 text-center">
            <div className="text-5xl font-black text-accent">{wpm} WPM</div>
            <button onClick={next} className="mt-3 rounded-full bg-accent px-6 py-2 font-black text-black">Go again</button>
            <Confetti />
          </motion.div>
        )}
        {best !== null && <p className="mt-3 text-center text-sm text-zinc-400">Your best: <b className="text-accent">{best} WPM</b></p>}
        <Leaderboard game="typing" higherBetter unit="WPM" onBest={setBest} />
      </div>
    </>
  );
}
