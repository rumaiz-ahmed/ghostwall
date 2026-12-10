"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PaperPlaneRight } from "@phosphor-icons/react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useGhostCtx } from "@/context/Ghost";
import { useLive } from "@/context/Live";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";

type Msg = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string };
type Prof = { id: string; display_name: string; avatar: string };

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function ChatPage() {
  const { id: other } = useParams<{ id: string }>();
  const { ghost } = useGhostCtx();
  const { online, markChatRead } = useLive();
  const toast = useToast();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [prof, setProf] = useState<Prof | null>(null);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const typingCh = useRef<RealtimeChannel | null>(null);
  const lastSent = useRef(0);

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
        markChatRead(other);
      });

    const ch = supabase
      .channel(`dm-${other}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const m = payload.new as Msg;
        const inConvo =
          (m.sender_id === me && m.recipient_id === other) || (m.sender_id === other && m.recipient_id === me);
        if (!inConvo) return;
        setMsgs((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));
        if (m.sender_id === other) {
          setTyping(false);
          markChatRead(other);
        }
      })
      .subscribe();

    let hide: ReturnType<typeof setTimeout> | null = null;
    const pair = [me, other].sort().join("-");
    const t = supabase
      .channel(`typing-${pair}`)
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload?.from !== other) return;
        setTyping(true);
        if (hide) clearTimeout(hide);
        hide = setTimeout(() => setTyping(false), 2500);
      })
      .subscribe();
    typingCh.current = t;

    return () => {
      active = false;
      if (hide) clearTimeout(hide);
      typingCh.current = null;
      supabase.removeChannel(ch);
      supabase.removeChannel(t);
    };
  }, [ghost, other, markChatRead]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length, typing]);

  function onType(v: string) {
    setText(v.slice(0, 1000));
    const t = Date.now();
    if (ghost && typingCh.current && t - lastSent.current > 1500) {
      lastSent.current = t;
      typingCh.current.send({ type: "broadcast", event: "typing", payload: { from: ghost.id } });
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !ghost) return;
    setText("");
    const { data, error } = await getSupabase()
      .from("messages")
      .insert({ sender_id: ghost.id, recipient_id: other, body })
      .select()
      .single();
    if (error) {
      toast(error.message, "error");
      setText(body);
    } else if (data) {
      setMsgs((cur) => (cur.some((x) => x.id === data.id) ? cur : [...cur, data as Msg]));
    }
  }

  const self = ghost?.id === other;

  return (
    <div className="flex h-[calc(100dvh-4.25rem)] flex-col md:h-screen">
      <PageHeader
        back="/chats"
        title={
          <Link href={`/u/${other}`} className="flex items-center gap-2.5">
            <Avatar id={other} emoji={prof?.avatar} size={34} online={online.has(other)} />
            <span className="flex flex-col leading-tight">
              <span>{prof?.display_name ?? "…"}</span>
              <span className="text-xs font-medium text-zinc-500">
                {typing ? "typing…" : online.has(other) ? "online" : "offline"}
              </span>
            </span>
          </Link>
        }
      />
      <div className="flex-1 space-y-1.5 overflow-y-auto px-4 py-4">
        {self && <p className="text-center text-zinc-500">You can&apos;t message yourself, ghost.</p>}
        {!self && msgs.length === 0 && (
          <p className="pt-10 text-center text-zinc-500">Start the conversation with {prof?.display_name ?? "this ghost"}.</p>
        )}
        {msgs.map((m, i) => {
          const mine = m.sender_id === ghost?.id;
          const prev = msgs[i - 1];
          const showTime = !prev || new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() > 5 * 60 * 1000;
          return (
            <div key={m.id}>
              {showTime && <div className="my-2 text-center text-[11px] text-zinc-600">{hhmm(m.created_at)}</div>}
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2 break-words whitespace-pre-wrap ${
                    mine ? "rounded-br-md bg-accent text-black" : "rounded-bl-md bg-white/10 text-white"
                  }`}
                >
                  {m.body}
                </div>
              </motion.div>
            </div>
          );
        })}
        <AnimatePresence>
          {typing && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white/10 px-4 py-3"
            >
              {[0, 1, 2].map((d) => (
                <motion.span
                  key={d}
                  className="h-1.5 w-1.5 rounded-full bg-zinc-400"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 0.7, repeat: Infinity, delay: d * 0.12 }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottom} />
      </div>
      {!self && (
        <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-3">
          <input
            value={text}
            onChange={(e) => onType(e.target.value)}
            placeholder="Message…"
            className="flex-1 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-white placeholder-zinc-600 outline-none focus:border-accent"
          />
          <motion.button
            whileTap={{ scale: 0.9 }}
            disabled={!text.trim()}
            className="flex items-center justify-center rounded-full bg-accent px-4 text-black disabled:opacity-40"
          >
            <PaperPlaneRight size={20} weight="fill" />
          </motion.button>
        </form>
      )}
    </div>
  );
}
