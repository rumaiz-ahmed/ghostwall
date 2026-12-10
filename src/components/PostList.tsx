"use client";

import { PostCard } from "@/components/PostCard";
import { useGhostCtx } from "@/context/Ghost";
import { useNow } from "@/hooks/useNow";
import { usePostMeta, type Post } from "@/hooks/usePosts";

export function PostList({
  posts,
  loaded = true,
  empty = "Nothing here yet.",
}: {
  posts: Post[];
  loaded?: boolean;
  empty?: string;
}) {
  const { ghost } = useGhostCtx();
  const now = useNow();
  const { meta, toggleLike } = usePostMeta(posts.map((p) => p.id), ghost?.id);

  if (!posts.length) {
    return <p className="p-8 text-center text-zinc-500">{loaded ? empty : "Loading…"}</p>;
  }
  return (
    <div>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} meta={meta[p.id]} now={now} onLike={toggleLike} />
      ))}
    </div>
  );
}
