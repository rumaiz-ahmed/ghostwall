"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";
import { useNow } from "@/hooks/useNow";
import { timeAgo } from "@/lib/time";

type Msg = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string };
type Prof = { id: string; display_name: string; avatar: string };

export default function ChatsPage() {
  const { ghost } = useGhostCtx();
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
      const { data: more } = await supabase
        .from("profiles")
        .select("id, display_name, avatar")
        .in("id", missing);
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

  return (
    <>
      <PageHeader title="Chats" />
      <section>
        {loaded && convos.length === 0 && (
          <p className="p-6 text-center text-zinc-500">No conversations yet. Say hi to someone below 👇</p>
        )}
        {convos.map(({ other, last }) => {
          const p = profiles[other];
          return (
            <Link
              key={other}
              href={`/chats/${other}`}
              className="flex items-center gap-3 border-b border-white/10 px-4 py-3 hover:bg-white/[0.03]"
            >
              <Avatar id={other} emoji={p?.avatar} size={48} />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <span className="truncate font-bold text-white">{p?.display_name ?? "Ghost"}</span>
                  <span className="shrink-0 text-xs text-zinc-500">{timeAgo(last.created_at, now)}</span>
                </div>
                <p className="truncate text-sm text-zinc-400">
                  {last.sender_id === ghost?.id ? "You: " : ""}
                  {last.body}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      <h2 className="px-4 pt-6 pb-2 text-sm font-bold tracking-widest text-zinc-500 uppercase">
        Ghosts on the wall
      </h2>
      <section className="grid grid-cols-2 gap-2 px-4 pb-6">
        {people.map((p) => (
          <Link
            key={p.id}
            href={`/chats/${p.id}`}
            className="flex items-center gap-2 rounded-2xl border border-white/10 p-3 hover:border-accent/50"
          >
            <Avatar id={p.id} emoji={p.avatar} size={36} />
            <span className="truncate text-sm font-semibold text-white">{p.display_name}</span>
          </Link>
        ))}
        {loaded && people.length === 0 && (
          <p className="col-span-2 text-sm text-zinc-500">
            You&apos;re the only ghost here. Share the link to get company.
          </p>
        )}
      </section>
    </>
  );
}
