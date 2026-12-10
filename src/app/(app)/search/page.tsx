"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useLive } from "@/context/Live";
import { PageHeader } from "@/components/Shell";
import { PostList } from "@/components/PostList";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";
import type { Post } from "@/hooks/usePosts";

type Prof = { id: string; display_name: string; avatar: string; bio: string };

const clean = (q: string) => q.replace(/[%_,()]/g, " ").trim();

export default function SearchPage() {
  const params = useSearchParams();
  const router = useRouter();
  const { ghost } = useGhostCtx();
  const { online } = useLive();
  const q = params.get("q") ?? "";
  const [input, setInput] = useState(q);
  const [tab, setTab] = useState<"Posts" | "Ghosts">("Posts");
  const [posts, setPosts] = useState<Post[]>([]);
  const [people, setPeople] = useState<Prof[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!ghost) return;
    const term = clean(q);
    const supabase = getSupabase();
    let active = true;
    (async () => {
      if (!term) {
        const { data } = await supabase
          .from("profiles")
          .select("id, display_name, avatar, bio")
          .order("created_at", { ascending: false })
          .limit(30);
        if (active) {
          setPeople((data as Prof[]) ?? []);
          setPosts([]);
          setLoaded(true);
        }
        return;
      }
      const [p, g] = await Promise.all([
        supabase
          .from("posts")
          .select("*, profiles(display_name, avatar)")
          .ilike("body", `%${term}%`)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("profiles")
          .select("id, display_name, avatar, bio")
          .ilike("display_name", `%${term.replace(/^#/, "")}%`)
          .limit(30),
      ]);
      if (!active) return;
      setPosts((p.data as unknown as Post[]) ?? []);
      setPeople((g.data as Prof[]) ?? []);
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [ghost, q]);

  return (
    <>
      <PageHeader title="Search" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setLoaded(false);
          router.replace(`/search?q=${encodeURIComponent(input.trim())}`);
        }}
        className="p-4"
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-3 focus-within:border-accent">
          <MagnifyingGlass size={20} className="text-zinc-500" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search posts, #hashtags and ghosts"
            className="w-full bg-transparent text-white placeholder-zinc-600 outline-none"
            autoFocus
          />
        </div>
      </form>

      <div className="flex border-b border-white/10">
        {(["Posts", "Ghosts"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`relative flex-1 py-3 text-sm font-bold ${tab === t ? "text-white" : "text-zinc-500 hover:bg-white/5"}`}
          >
            {t} {loaded && <span className="text-zinc-500">{t === "Posts" ? posts.length : people.length}</span>}
            {tab === t && (
              <motion.span
                layoutId="search-tab"
                className="absolute inset-x-1/3 bottom-0 h-1 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        ))}
      </div>

      {tab === "Posts" ? (
        <PostList posts={posts} loaded={loaded} empty={q ? `No posts match “${q}”.` : "Search for something above."} />
      ) : (
        <div>
          {people.map((p) => (
            <Link
              key={p.id}
              href={`/u/${p.id}`}
              className="flex items-center gap-3 border-b border-white/10 px-4 py-3 hover:bg-white/[0.03]"
            >
              <Avatar id={p.id} emoji={p.avatar} size={46} online={online.has(p.id)} />
              <div className="min-w-0">
                <div className="truncate font-bold text-white">{p.display_name}</div>
                {p.bio && <div className="truncate text-sm text-zinc-400">{p.bio}</div>}
              </div>
            </Link>
          ))}
          {loaded && people.length === 0 && <p className="p-8 text-center text-zinc-500">No ghosts found.</p>}
        </div>
      )}
    </>
  );
}
