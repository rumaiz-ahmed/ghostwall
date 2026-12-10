"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ChatCircleDots } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useLive } from "@/context/Live";
import { PageHeader } from "@/components/Shell";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";
import { useNow } from "@/hooks/useNow";
import { timeAgo } from "@/lib/time";

type Msg = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string };
type Prof = { id: string; display_name: string; avatar: string };

export default function ChatsPage() {
  const { ghost } = useGhostCtx();
  const { online } = useLive();
  const now = useNow();
  const [convos, setConvos] = useState<{ other: string; last: Msg }[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Prof>>({});
  const [people, setPeople] = useState<Prof[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (!ghost) return;
    const supabase = getSupabase();
    const { data } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${ghost.id},recipient_id.eq.${ghost.id}`)
      .order("created_at", { ascending: false })
      .limit(300);
    const last = new Map<string, Msg>();
    ((data as Msg[]) ?? []).forEach((m) => {
      const other = m.sender_id === ghost.id ? m.recipient_id : m.sender_id;
      if (!last.has(other)) last.set(other, m);
    });
    const list = [...last.entries()].map(([other, m]) => ({ other, last: m }));
    setConvos(list);

    const { data: ppl } = await supabase
      .from("profiles")
      .select("id, display_name, avatar")
      .order("created_at", { ascending: false })
      .limit(40);
    const all = (ppl as Prof[]) ?? [];
    const map: Record<string, Prof> = {};
    all.forEach((p) => (map[p.id] = p));
    const missing = list.map((c) => c.other).filter((id) => !map[id]);
    if (missing.length) {
      const { data: more } = await supabase.from("profiles").select("id, display_name, avatar").in("id", missing);
      ((more as Prof[]) ?? []).forEach((p) => (map[p.id] = p));
    }
    setProfiles(map);
    setPeople(all.filter((p) => p.id !== ghost.id));
    setLoaded(true);
  }, [ghost]);

  useEffect(() => {
    if (!ghost) return;
    load();
    const supabase = getSupabase();
    const ch = supabase
      .channel("chats-list")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ghost, load]);

  const sortedPeople = [...people].sort((a, b) => Number(online.has(b.id)) - Number(online.has(a.id)));

  return (
    <>
      <PageHeader title="Chats" />
      <section>
        {loaded && convos.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-10 text-center text-zinc-500">
            <ChatCircleDots size={44} weight="duotone" />
            No conversations yet. Say hi to someone below.
          </div>
        )}
        {convos.map(({ other, last }, i) => {
          const p = profiles[other];
          const unread =
            last.sender_id !== ghost?.id &&
            typeof window !== "undefined" &&
            new Date(last.created_at).getTime() > Number(localStorage.getItem(`gw-read-${other}`) || 0);
          return (
            <motion.div key={other} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }}>
              <Link
                href={`/chats/${other}`}
                className="flex items-center gap-3 border-b border-white/10 px-4 py-3 hover:bg-white/[0.03]"
              >
                <Avatar id={other} emoji={p?.avatar} size={48} online={online.has(other)} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <span className={`truncate ${unread ? "font-black text-white" : "font-bold text-white"}`}>
                      {p?.display_name ?? "Ghost"}
                    </span>
                    <span className="shrink-0 text-xs text-zinc-500">{timeAgo(last.created_at, now)}</span>
                  </div>
                  <p className={`truncate text-sm ${unread ? "font-semibold text-white" : "text-zinc-400"}`}>
                    {last.sender_id === ghost?.id ? "You: " : ""}
                    {last.body}
                  </p>
                </div>
                {unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />}
              </Link>
            </motion.div>
          );
        })}
      </section>

      <h2 className="px-4 pt-6 pb-2 text-sm font-bold tracking-widest text-zinc-500 uppercase">Ghosts on the wall</h2>
      <section className="grid grid-cols-2 gap-2 px-4 pb-6">
        {sortedPeople.map((p, i) => (
          <motion.div key={p.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
            <Link
              href={`/chats/${p.id}`}
              className="flex items-center gap-2 rounded-2xl border border-white/10 p-3 transition hover:border-accent/50 hover:bg-white/[0.03]"
            >
              <Avatar id={p.id} emoji={p.avatar} size={36} online={online.has(p.id)} />
              <span className="truncate text-sm font-semibold text-white">{p.display_name}</span>
            </Link>
          </motion.div>
        ))}
        {loaded && people.length === 0 && (
          <p className="col-span-2 text-sm text-zinc-500">You&apos;re the only ghost here. Share the link to get company.</p>
        )}
      </section>
    </>
  );
}
