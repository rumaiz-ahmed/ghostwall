"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { ChatsCircle } from "@phosphor-icons/react";
import { PostCard } from "@/components/PostCard";
import { Skeleton } from "@/components/Skeleton";
import { useGhostCtx } from "@/context/Ghost";
import { useNow } from "@/hooks/useNow";
import { usePostMeta, type Post } from "@/hooks/usePosts";

export function PostList({
  posts,
  loaded = true,
  empty = "Nothing here yet.",
  focusId,
}: {
  posts: Post[];
  loaded?: boolean;
  empty?: string;
  focusId?: string;
}) {
  const { ghost } = useGhostCtx();
  const now = useNow();
  const [gone, setGone] = useState<Set<string>>(new Set());
  const visible = posts.filter((p) => !gone.has(p.id));
  const { meta, toggleLike } = usePostMeta(visible.map((p) => p.id), ghost?.id);

  if (!visible.length) {
    if (!loaded) return <Skeleton rows={3} />;
    return (
      <div className="flex flex-col items-center gap-2 p-10 text-center text-zinc-500">
        <ChatsCircle size={40} weight="duotone" />
        {empty}
      </div>
    );
  }
  return (
    <div>
      <AnimatePresence initial={false}>
        {visible.map((p) => (
          <PostCard
            key={p.id}
            post={p}
            meta={meta[p.id]}
            now={now}
            myId={ghost?.id}
            onLike={toggleLike}
            onDeleted={(id) => setGone((g) => new Set(g).add(id))}
            focus={p.id === focusId}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
