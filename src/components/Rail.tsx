"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Fire, Hash, MagnifyingGlass, Users } from "@phosphor-icons/react";
import { getSupabase } from "@/lib/supabase";
import { useGhostCtx } from "@/context/Ghost";
import { useLive } from "@/context/Live";
import { Avatar } from "@/components/Avatar";
import { GhostOfDay } from "@/components/GhostOfDay";
import { topTags } from "@/lib/text";

type Prof = { id: string; display_name: string; avatar: string };

export function Rail() {
  const router = useRouter();
  const { ghost } = useGhostCtx();
  const { online } = useLive();
  const [q, setQ] = useState("");
  const [tags, setTags] = useState<[string, number][]>([]);
  const [people, setPeople] = useState<Prof[]>([]);

  useEffect(() => {
    if (!ghost) return;
    const supabase = getSupabase();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      const { data } = await supabase
        .from("posts")
        .select("body")
        .order("created_at", { ascending: false })
        .limit(300);
      setTags(topTags((data ?? []).map((p: { body: string }) => p.body), 5));
    };
    load();
    const ch = supabase
      .channel("rail-trending")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(load, 800);
      })
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(ch);
    };
  }, [ghost]);

  const onlineKey = [...online].filter((id) => id !== ghost?.id).slice(0, 6).join(",");
  useEffect(() => {
    if (!onlineKey) return;
    getSupabase()
      .from("profiles")
      .select("id, display_name, avatar")
      .in("id", onlineKey.split(","))
      .then(({ data }) => setPeople((data as Prof[]) ?? []));
  }, [onlineKey]);

  const shownPeople = onlineKey ? people : [];

  return (
    <aside className="sticky top-0 hidden h-screen w-80 shrink-0 space-y-4 overflow-y-auto p-4 lg:block">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 focus-within:border-accent"
      >
        <MagnifyingGlass size={18} className="text-zinc-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search ghosts and posts"
          className="w-full bg-transparent text-sm text-white placeholder-zinc-600 outline-none"
        />
      </form>

      <GhostOfDay compact />

      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-black text-white">
          <Fire size={20} weight="fill" className="text-accent" /> Trending
        </h2>
        {tags.length === 0 && <p className="text-sm text-zinc-500">Use #hashtags in posts to start a trend.</p>}
        {tags.map(([t, n], i) => (
          <motion.div key={t} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <Link
              href={`/search?q=${encodeURIComponent("#" + t)}`}
              className="flex items-center justify-between rounded-xl px-2 py-2 hover:bg-white/5"
            >
              <span className="flex items-center gap-1 font-bold text-white">
                <Hash size={16} className="text-accent" />
                {t}
              </span>
              <span className="text-xs text-zinc-500">{n} {n === 1 ? "post" : "posts"}</span>
            </Link>
          </motion.div>
        ))}
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-black text-white">
          <Users size={20} weight="fill" className="text-accent" /> Online now
          <span className="ml-auto text-sm font-bold text-accent">{online.size}</span>
        </h2>
        {shownPeople.length === 0 && <p className="text-sm text-zinc-500">No one else is here yet.</p>}
        {shownPeople.map((p) => (
          <Link key={p.id} href={`/u/${p.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5">
            <Avatar id={p.id} emoji={p.avatar} size={34} online />
            <span className="truncate text-sm font-semibold text-white">{p.display_name}</span>
          </Link>
        ))}
      </section>

      <a
        href="https://supabase.com"
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-emerald-400/[0.10] to-transparent p-4 transition hover:border-emerald-300/60"
      >
        <div className="text-xs font-bold tracking-widest text-emerald-300 uppercase">Supabase Builder Day · Dec 10, 2026</div>
        <p className="mt-1 text-sm text-zinc-300">
          A project built to show off what Supabase can do: anonymous auth, Postgres + RLS, Realtime, presence and broadcast.
        </p>
      </a>
    </aside>
  );
}
