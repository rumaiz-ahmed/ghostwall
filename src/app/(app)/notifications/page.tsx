"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Bell, ChatCircle, Heart, UserPlus } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useLive } from "@/context/Live";
import { PageHeader } from "@/components/Shell";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";
import { useNow } from "@/hooks/useNow";
import { timeAgo } from "@/lib/time";

type Prof = { id: string; display_name: string; avatar: string };
type Note = {
  key: string;
  kind: "like" | "reply" | "follow";
  actor: string;
  at: string;
  href: string;
  snippet?: string;
};

export default function NotificationsPage() {
  const { ghost } = useGhostCtx();
  const { markNotifsSeen } = useLive();
  const now = useNow();
  const [notes, setNotes] = useState<Note[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Prof>>({});
  const [loaded, setLoaded] = useState(false);
  const [seenAt, setSeenAt] = useState(0);

  useEffect(() => {
    if (!ghost) return;
    setSeenAt(Number(localStorage.getItem("gw-notif-seen") || 0));
    const supabase = getSupabase();
    let active = true;
    (async () => {
      const [likes, replies, follows] = await Promise.all([
        supabase
          .from("likes")
          .select("post_id, user_id, created_at, posts!inner(user_id, body)")
          .eq("posts.user_id", ghost.id)
          .neq("user_id", ghost.id)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("posts")
          .select("id, user_id, body, created_at, parent_id, parent:posts!parent_id!inner(user_id, body)")
          .eq("parent.user_id", ghost.id)
          .neq("user_id", ghost.id)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("follows")
          .select("follower_id, created_at")
          .eq("followee_id", ghost.id)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);
      type L = { post_id: string; user_id: string; created_at: string; posts: { body: string } | { body: string }[] };
      type R = { id: string; user_id: string; body: string; created_at: string; parent_id: string };
      type F = { follower_id: string; created_at: string };
      const first = <T,>(x: T | T[]) => (Array.isArray(x) ? x[0] : x);
      const list: Note[] = [
        ...((likes.data as unknown as L[]) ?? []).map((l) => ({
          key: `l-${l.post_id}-${l.user_id}`,
          kind: "like" as const,
          actor: l.user_id,
          at: l.created_at,
          href: `/post/${l.post_id}`,
          snippet: first(l.posts)?.body,
        })),
        ...((replies.data as unknown as R[]) ?? []).map((r) => ({
          key: `r-${r.id}`,
          kind: "reply" as const,
          actor: r.user_id,
          at: r.created_at,
          href: `/post/${r.parent_id}`,
          snippet: r.body,
        })),
        ...((follows.data as unknown as F[]) ?? []).map((f) => ({
          key: `f-${f.follower_id}`,
          kind: "follow" as const,
          actor: f.follower_id,
          at: f.created_at,
          href: `/u/${f.follower_id}`,
        })),
      ].sort((a, b) => b.at.localeCompare(a.at));
      const ids = [...new Set(list.map((n) => n.actor))];
      const map: Record<string, Prof> = {};
      if (ids.length) {
        const { data } = await supabase.from("profiles").select("id, display_name, avatar").in("id", ids);
        ((data as Prof[]) ?? []).forEach((p) => (map[p.id] = p));
      }
      if (!active) return;
      setProfiles(map);
      setNotes(list);
      setLoaded(true);
      markNotifsSeen();
    })();
    return () => {
      active = false;
    };
  }, [ghost, markNotifsSeen]);

  const Icon = { like: Heart, reply: ChatCircle, follow: UserPlus };
  const color = { like: "text-pink-500", reply: "text-sky-400", follow: "text-accent" };
  const verb = { like: "liked your post", reply: "replied to your post", follow: "followed you" };

  return (
    <>
      <PageHeader title="Notifications" />
      {loaded && notes.length === 0 && (
        <div className="flex flex-col items-center gap-2 p-12 text-center text-zinc-500">
          <Bell size={44} weight="duotone" />
          Nothing yet. Post something and the likes, replies and follows will land here.
        </div>
      )}
      {notes.map((n, i) => {
        const I = Icon[n.kind];
        const p = profiles[n.actor];
        const fresh = new Date(n.at).getTime() > seenAt;
        return (
          <motion.div
            key={n.key}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i, 8) * 0.04 }}
          >
            <Link
              href={n.href}
              className={`flex gap-3 border-b border-white/10 px-4 py-3 hover:bg-white/[0.03] ${fresh ? "bg-accent/[0.05]" : ""}`}
            >
              <I size={28} weight="fill" className={`mt-1 shrink-0 ${color[n.kind]}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Avatar id={n.actor} emoji={p?.avatar} size={30} />
                  <span className="truncate text-sm text-white">
                    <b>{p?.display_name ?? "A ghost"}</b> {verb[n.kind]}
                  </span>
                  <span className="ml-auto shrink-0 text-xs text-zinc-500">{timeAgo(n.at, now)}</span>
                </div>
                {n.snippet && <p className="mt-1 truncate text-sm text-zinc-400">{n.snippet}</p>}
              </div>
            </Link>
          </motion.div>
        );
      })}
    </>
  );
}
