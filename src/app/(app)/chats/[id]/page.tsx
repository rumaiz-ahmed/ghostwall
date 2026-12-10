"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";

type Msg = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string };
type Prof = { id: string; display_name: string; avatar: string };

export default function ChatPage() {
  const { id: other } = useParams<{ id: string }>();
  const { ghost } = useGhostCtx();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [prof, setProf] = useState<Prof | null>(null);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ghost) return;
    const supabase = getSupabase();
    let active = true;
    const me = ghost.id;

    supabase.from("profiles").select("id, display_name, avatar").eq("id", other).maybeSingle()
      .then(({ data }) => active && data && setProf(data as Prof));

    supabase
      .from("messages")
      .select("*")
      .or(`and(sender_id.eq.${me},recipient_id.eq.${other}),and(sender_id.eq.${other},recipient_id.eq.${me})`)
      .order("created_at", { ascending: true })
      .limit(300)
      .then(({ data }) => {
        if (!active) return;
        setMsgs((cur) => {
          const map = new Map<string, Msg>();
          [...cur, ...((data as Msg[]) ?? [])].forEach((m) => map.set(m.id, m));
          return [...map.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
        });
      });

    const ch = supabase
      .channel(`dm-${other}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const m = payload.new as Msg;
        const inConvo =
          (m.sender_id === me && m.recipient_id === other) ||
          (m.sender_id === other && m.recipient_id === me);
        if (!inConvo) return;
        setMsgs((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));
      })
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(ch);
    };
  }, [ghost, other]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !ghost) return;
    setText("");
    setErr(null);
    const { data, error } = await getSupabase()
      .from("messages")
      .insert({ sender_id: ghost.id, recipient_id: other, body })
      .select()
      .single();
    if (error) {
      setErr(error.message);
      setText(body);
    } else if (data) {
      setMsgs((cur) => (cur.some((x) => x.id === data.id) ? cur : [...cur, data as Msg]));
    }
  }

  const self = ghost?.id === other;

  return (
    <div className="flex h-[calc(100vh-5rem)] flex-col md:h-screen">
      <PageHeader
        back="/chats"
        title={
          <Link href={`/u/${other}`} className="flex items-center gap-2">
            <Avatar id={other} emoji={prof?.avatar} size={32} />
            {prof?.display_name ?? "…"}
          </Link>
        }
      />
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {self && <p className="text-center text-zinc-500">You can&apos;t message yourself, ghost.</p>}
        {!self && msgs.length === 0 && (
          <p className="pt-10 text-center text-zinc-500">
            Start the conversation with {prof?.display_name ?? "this ghost"} 👋
          </p>
        )}
        {msgs.map((m) => {
          const mine = m.sender_id === ghost?.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`gw-in max-w-[78%] rounded-2xl px-4 py-2 break-words whitespace-pre-wrap ${
                  mine ? "rounded-br-md bg-accent text-black" : "rounded-bl-md bg-white/10 text-white"
                }`}
              >
                {m.body}
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      {!self && (
        <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 1000))}
            placeholder="Message…"
            className="flex-1 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-accent"
          />
          <button
            disabled={!text.trim()}
            className="rounded-full bg-accent px-5 font-bold text-black disabled:opacity-40"
          >
            Send
          </button>
        </form>
      )}
      {err && <p className="px-4 pb-2 text-sm text-red-400">{err}</p>}
    </div>
  );
}
