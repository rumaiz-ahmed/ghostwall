"use client";

import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { HotTake } from "@/components/HotTake";
import { Composer } from "@/components/Composer";
import { PostList } from "@/components/PostList";
import { usePosts } from "@/hooks/usePosts";

export default function Home() {
  const { ghost, error } = useGhostCtx();
  const { posts, loaded } = usePosts({ parentId: null }, !!ghost);

  return (
    <>
      <PageHeader title="Home" />
      {error && (
        <p className="m-4 rounded-xl border border-red-500/40 p-3 text-sm text-red-400">
          Couldn&apos;t join: {error}
        </p>
      )}
      <div className="border-b border-white/10 p-4">
        <HotTake ghostId={ghost?.id} ready={!!ghost} />
      </div>
      {ghost && <Composer ghost={ghost} />}
      <PostList posts={posts} loaded={loaded} empty="No whispers yet. Be the first." />
    </>
  );
}
