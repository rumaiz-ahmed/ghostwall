"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { UserPlus } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { HotTake } from "@/components/HotTake";
import { GhostOfDay } from "@/components/GhostOfDay";
import { Composer } from "@/components/Composer";
import { PostList } from "@/components/PostList";
import { usePosts } from "@/hooks/usePosts";
import { useFollows } from "@/hooks/useFollows";

const TABS = ["For you", "Following"] as const;

export default function Home() {
  const { ghost, error } = useGhostCtx();
  const [tab, setTab] = useState<(typeof TABS)[number]>("For you");
  const { ids: following } = useFollows(ghost?.id);
  const all = usePosts({ parentId: null }, !!ghost && tab === "For you", "home");
  const fol = usePosts(
    { parentId: null, userIds: following ?? undefined },
    !!ghost && tab === "Following" && following !== null,
    "following",
  );
  const cur = tab === "For you" ? all : fol;

  return (
    <>
      <PageHeader title="Home" />
      {error && (
        <p className="m-4 rounded-xl border border-red-500/40 p-3 text-sm text-red-400">
          Couldn&apos;t join: {error}
        </p>
      )}
      <div className="space-y-3 border-b border-white/10 p-4">
        <GhostOfDay />
        <HotTake ghostId={ghost?.id} ready={!!ghost} />
      </div>
      {ghost && <Composer ghost={ghost} />}

      <div className="sticky top-[57px] z-10 flex border-b border-white/10 bg-black/75 backdrop-blur-xl">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`relative flex-1 py-3 text-sm font-bold transition-colors ${
              tab === t ? "text-white" : "text-zinc-500 hover:bg-white/5"
            }`}
          >
            {t}
            {tab === t && (
              <motion.span
                layoutId="home-tab"
                className="absolute inset-x-1/3 bottom-0 h-1 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        ))}
      </div>

      {tab === "Following" && following !== null && following.length === 0 ? (
        <div className="flex flex-col items-center gap-3 p-10 text-center text-zinc-500">
          <UserPlus size={40} weight="duotone" />
          You&apos;re not following anyone yet.
          <Link href="/chats" className="rounded-full bg-accent px-4 py-2 text-sm font-bold text-black">
            Find ghosts
          </Link>
        </div>
      ) : (
        <PostList
          posts={cur.posts}
          loaded={cur.loaded}
          empty={tab === "For you" ? "No whispers yet. Be the first." : "Nothing from the ghosts you follow yet."}
        />
      )}
    </>
  );
}
