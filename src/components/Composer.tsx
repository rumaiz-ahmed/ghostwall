"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { PaperPlaneRight } from "@phosphor-icons/react";
import { getSupabase } from "@/lib/supabase";
import { Avatar } from "@/components/Avatar";
import { useToast } from "@/context/Toast";
import type { Ghost } from "@/hooks/useGhost";

const MAX = 280;

function Ring({ n }: { n: number }) {
  const r = 11;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, n / MAX);
  const warn = n > 260;
  return (
    <span className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 28 28" className="-rotate-90">
        <circle cx="14" cy="14" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
        <motion.circle
          cx="14"
          cy="14"
          r={r}
          fill="none"
          stroke={warn ? "#fb7185" : "#39ff88"}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
      </svg>
      {warn && <span className="text-xs font-bold text-rose-400">{MAX - n}</span>}
    </span>
  );
}

export function Composer({
  ghost,
  parentId,
  placeholder = "What's happening on the wall? Try a #hashtag",
  cta = "Post",
}: {
  ghost: Ghost;
  parentId?: string;
  placeholder?: string;
  cta?: string;
}) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const toast = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    const { error } = await getSupabase()
      .from("posts")
      .insert({ user_id: ghost.id, display_name: ghost.name, body: text, parent_id: parentId ?? null });
    setBusy(false);
    if (error) toast(error.message, "error");
    else {
      setBody("");
      if (ref.current) ref.current.style.height = "auto";
    }
  }

  return (
    <form onSubmit={submit} className="flex gap-3 border-b border-white/10 px-4 py-3">
      <Avatar id={ghost.id} emoji={ghost.avatar} />
      <div className="flex-1">
        <textarea
          ref={ref}
          value={body}
          onChange={(e) => {
            setBody(e.target.value.slice(0, MAX));
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
          }}
          maxLength={MAX}
          rows={2}
          placeholder={placeholder}
          className="w-full resize-none bg-transparent pt-2 text-lg text-white placeholder-zinc-600 outline-none"
        />
        <div className="flex items-center justify-between pt-1">
          <Ring n={body.length} />
          <motion.button
            type="submit"
            disabled={busy || !body.trim()}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.04 }}
            className="flex items-center gap-2 rounded-full bg-accent px-5 py-1.5 font-bold text-black disabled:opacity-40"
          >
            {cta}
            <PaperPlaneRight size={16} weight="fill" />
          </motion.button>
        </div>
      </div>
    </form>
  );
}
