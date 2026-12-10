"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChatCircle, Crown, Heart, Medal, NotePencil, UserPlus } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useLive } from "@/context/Live";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { Avatar } from "@/components/Avatar";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { Confetti } from "@/components/Confetti";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { useFollows } from "@/hooks/useFollows";

const RANGES = [
  { label: "24 hours", hours: 24 },
  { label: "7 days", hours: 24 * 7 },
] as const;

export default function GhostsPage() {
  const { ghost } = useGhostCtx();
  const { online } = useLive();
  const toast = useToast();
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[0]);
  const { rows, loaded } = useLeaderboard(range.hours, 10, !!ghost);
  const { ids: following, toggle } = useFollows(ghost?.id);
  const top = rows[0];
  const rest = rows.slice(1);
  const mineIdx = rows.findIndex((r) => r.user_id === ghost?.id);

  return (
    <>
      <PageHeader title="Hall of Ghosts" />
      <div className="flex border-b border-white/10">
        {RANGES.map((r) => (
          <button
            key={r.label}
            onClick={() => setRange(r)}
            className={`relative flex-1 py-3 text-sm font-bold ${range.label === r.label ? "text-white" : "text-zinc-500 hover:bg-white/5"}`}
          >
            {r.label}
            {range.label === r.label && (
              <motion.span
                layoutId="range-tab"
                className="absolute inset-x-1/3 bottom-0 h-1 rounded-full bg-amber-300"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        ))}
      </div>

      {loaded && !top && (
        <div className="flex flex-col items-center gap-3 p-12 text-center text-zinc-500">
          <Crown size={52} weight="duotone" className="text-amber-300" />
          Nobody has earned points in this window yet. Post something to take the crown.
          <Link href="/" className="rounded-full bg-accent px-5 py-2 font-bold text-black">Go post</Link>
        </div>
      )}

      {top && (
        <motion.section
          key={`${range.label}-${top.user_id}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-amber-400/[0.14] to-transparent px-6 pt-8 pb-6 text-center"
        >
          <Confetti count={28} />
          <div className="text-xs font-bold tracking-[0.3em] text-amber-300 uppercase">
            {range.hours === 24 ? "Ghost of the day" : "Ghost of the week"}
          </div>
          <motion.div
            initial={{ scale: 0.4, rotate: -25 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 12 }}
            className="relative mx-auto mt-5 w-fit"
          >
            <Crown size={44} weight="fill" className="absolute -top-9 left-1/2 -translate-x-1/2 -rotate-6 text-amber-300 drop-shadow-[0_0_14px_rgba(252,211,77,0.7)]" />
            <Avatar id={top.user_id} emoji={top.avatar} size={104} online={online.has(top.user_id)} />
          </motion.div>
          <Link href={`/u/${top.user_id}`} className="mt-3 block text-3xl font-black text-white hover:underline">
            {top.display_name}
          </Link>
          {top.bio && <p className="mt-1 text-zinc-400">{top.bio}</p>}
          <div className="mt-4 text-6xl font-black text-amber-300">
            <AnimatedNumber value={top.score} />
            <span className="ml-1 text-lg font-bold text-zinc-500">pts</span>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-bold text-zinc-300">
            <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5"><NotePencil size={14} /> {top.posts} posts</span>
            <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5"><ChatCircle size={14} /> {top.replies} replies</span>
            <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5"><Heart size={14} weight="fill" className="text-pink-400" /> {top.likes_received} likes</span>
            <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5"><ChatCircle size={14} weight="fill" className="text-sky-400" /> {top.replies_received} replies received</span>
          </div>
          {top.user_id !== ghost?.id && (
            <div className="mt-5 flex justify-center gap-2">
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={async () => {
                  const now = await toggle(top.user_id);
                  toast(now ? `Following ${top.display_name}` : "Unfollowed", "success");
                }}
                className={`flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-black ${
                  following?.includes(top.user_id) ? "border border-white/30 text-white" : "bg-amber-300 text-black"
                }`}
              >
                <UserPlus size={18} weight="bold" />
                {following?.includes(top.user_id) ? "Following" : "Follow"}
              </motion.button>
              <Link href={`/chats/${top.user_id}`} className="flex items-center gap-1.5 rounded-full border border-white/30 px-5 py-2 text-sm font-bold text-white hover:bg-white/10">
                <ChatCircle size={18} weight="bold" /> Message
              </Link>
            </div>
          )}
          {top.user_id === ghost?.id && <p className="mt-4 font-bold text-amber-300">That&apos;s you. Enjoy the crown.</p>}
        </motion.section>
      )}

      {mineIdx > 0 && (
        <p className="border-b border-white/10 bg-accent/[0.06] px-4 py-2 text-center text-sm text-accent">
          You&apos;re #{mineIdx + 1} right now. {rows[0].score - rows[mineIdx].score} pts behind the crown.
        </p>
      )}
      {loaded && top && mineIdx < 0 && (
        <p className="border-b border-white/10 px-4 py-2 text-center text-sm text-zinc-500">
          Post, reply and get liked to join the board.
        </p>
      )}

      <AnimatePresence initial={false}>
        {rest.map((r, i) => (
          <motion.div
            key={`${range.label}-${r.user_id}`}
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i, 8) * 0.04 }}
          >
            <Link
              href={`/u/${r.user_id}`}
              className={`flex items-center gap-3 border-b border-white/10 px-4 py-3 hover:bg-white/[0.03] ${
                r.user_id === ghost?.id ? "bg-accent/[0.06]" : ""
              }`}
            >
              <span className="flex w-7 justify-center font-black text-zinc-500">
                {i < 2 ? <Medal size={22} weight="fill" className={i === 0 ? "text-zinc-300" : "text-amber-600"} /> : i + 2}
              </span>
              <Avatar id={r.user_id} emoji={r.avatar} size={42} online={online.has(r.user_id)} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-white">{r.display_name}</div>
                <div className="truncate text-xs text-zinc-500">
                  {r.posts + r.replies} posts · {r.likes_received} likes · {r.replies_received} replies received
                </div>
              </div>
              <span className="text-xl font-black text-amber-300">{r.score}</span>
            </Link>
          </motion.div>
        ))}
      </AnimatePresence>

      <p className="p-6 text-center text-xs text-zinc-600">
        Points: post 3, reply 1, like received 2, reply received 2. Self-interactions don&apos;t count.
      </p>
    </>
  );
}
