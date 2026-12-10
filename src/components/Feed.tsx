"use client";

import { AnimatePresence, motion } from "motion/react";
import { Avatar } from "@/components/Avatar";
import { useNow } from "@/hooks/useNow";
import { usePosts } from "@/hooks/usePosts";
import { timeAgo } from "@/lib/time";

// Big-screen (projector) feed: top-level posts only, no interaction.
export function Feed({ ready = true }: { big?: boolean; ready?: boolean }) {
  const { posts } = usePosts({ parentId: null }, ready, "screen");
  const now = useNow();

  if (posts.length === 0) {
    return <p className="text-3xl text-zinc-500">No whispers yet. Be the first.</p>;
  }
  return (
    <ul className="space-y-5">
      <AnimatePresence initial={false}>
        {posts.map((p) => (
          <motion.li
            key={p.id}
            layout
            initial={{ opacity: 0, y: -40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
          >
            <div className="flex items-center gap-4 text-2xl">
              <Avatar id={p.user_id} emoji={p.profiles?.avatar} size={52} />
              <span className="font-bold text-accent">{p.profiles?.display_name ?? p.display_name}</span>
              <span className="ml-auto text-zinc-500">{timeAgo(p.created_at, now)}</span>
            </div>
            <p className="mt-3 text-4xl leading-tight font-semibold break-words text-white">{p.body}</p>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
