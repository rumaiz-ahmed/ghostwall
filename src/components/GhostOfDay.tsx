"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { CaretRight, Crown, Sparkle } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { Avatar } from "@/components/Avatar";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { useLeaderboard } from "@/hooks/useLeaderboard";

// Compact "Ghost of the Day" spotlight used on Home and in the right rail.
export function GhostOfDay({ compact = false }: { compact?: boolean }) {
  const { ghost } = useGhostCtx();
  const { rows, loaded } = useLeaderboard(24, 1, !!ghost);
  const top = rows[0];

  return (
    <Link
      href="/ghosts"
      className="group relative block overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-400/[0.12] via-transparent to-transparent p-4 transition hover:border-amber-300/60"
    >
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-amber-300/20 blur-2xl"
        animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 4, repeat: Infinity }}
      />
      <div className="relative flex items-center gap-2 text-xs font-bold tracking-widest text-amber-300 uppercase">
        <Crown size={16} weight="fill" />
        Ghost of the day
        <CaretRight size={12} weight="bold" className="ml-auto transition group-hover:translate-x-1" />
      </div>
      {!loaded ? (
        <div className="mt-3 h-12 animate-pulse rounded-xl bg-white/5" />
      ) : top ? (
        <div className="relative mt-3 flex items-center gap-3">
          <motion.div
            initial={{ scale: 0.6, rotate: -15 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 14 }}
            className="relative"
          >
            <Avatar id={top.user_id} emoji={top.avatar} size={compact ? 46 : 58} />
            <Crown size={compact ? 18 : 22} weight="fill" className="absolute -top-3 left-1/2 -translate-x-1/2 -rotate-12 text-amber-300" />
          </motion.div>
          <div className="min-w-0 flex-1">
            <div className={`truncate font-black text-white ${compact ? "text-base" : "text-xl"}`}>{top.display_name}</div>
            <div className="truncate text-xs text-zinc-400">
              {top.posts + top.replies} posts · {top.likes_received} likes · {top.replies_received} replies received
            </div>
          </div>
          <div className="text-right">
            <div className={`font-black text-amber-300 ${compact ? "text-2xl" : "text-3xl"}`}>
              <AnimatedNumber value={top.score} />
            </div>
            <div className="text-[10px] font-bold tracking-widest text-zinc-500 uppercase">pts</div>
          </div>
        </div>
      ) : (
        <div className="relative mt-3 flex items-center gap-2 text-sm text-zinc-400">
          <Sparkle size={18} weight="fill" className="text-amber-300" />
          No one is crowned yet. Post, reply and get liked to claim it.
        </div>
      )}
    </Link>
  );
}
