"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { timeAgo } from "@/lib/time";

export type Post = {
  id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
};

const LIMIT = 50;

export function Feed({ big = false, ready = true }: { big?: boolean; ready?: boolean }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const supabase = getSupabase();
    let active = true;

    supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(LIMIT)
      .then(({ data }) => {
        if (!active || !data) return;
        // merge with anything that arrived over realtime during the fetch
        setPosts((cur) => {
          const map = new Map<string, Post>();
          [...cur, ...(data as Post[])].forEach((p) => map.set(p.id, p));
          return [...map.values()]
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .slice(0, LIMIT);
        });
      });

    const channel = supabase
      .channel(`posts-feed-${big ? "screen" : "phone"}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload) => {
          const p = payload.new as Post;
          setPosts((cur) =>
            cur.some((x) => x.id === p.id) ? cur : [p, ...cur].slice(0, LIMIT),
          );
        },
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [ready, big]);

  if (posts.length === 0) {
    return (
      <p className={`text-zinc-500 ${big ? "text-3xl" : "text-sm"}`}>
        No whispers yet. Be the first.
      </p>
    );
  }

  return (
    <ul className={big ? "space-y-5" : "space-y-3"}>
      {posts.map((p) => (
        <li
          key={p.id}
          className={`gw-in rounded-2xl border border-white/10 bg-white/[0.03] ${
            big ? "p-6" : "p-4"
          }`}
        >
          <div className={`flex items-baseline justify-between gap-3 ${big ? "text-2xl" : "text-sm"}`}>
            <span className="font-bold text-accent">{p.display_name}</span>
            <span className="text-zinc-500">{timeAgo(p.created_at, now)}</span>
          </div>
          <p className={`mt-1 break-words text-white ${big ? "text-4xl leading-tight font-semibold" : "text-base"}`}>
            {p.body}
          </p>
        </li>
      ))}
    </ul>
  );
}
