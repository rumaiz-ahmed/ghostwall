"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";

type Live = {
  online: Set<string>;
  crownId: string | null;
  chatUnread: number;
  notifUnread: number;
  markChatRead: (otherId: string) => void;
  markNotifsSeen: () => void;
  refreshBadges: () => void;
};

const Ctx = createContext<Live>({
  online: new Set(),
  crownId: null,
  chatUnread: 0,
  notifUnread: 0,
  markChatRead: () => {},
  markNotifsSeen: () => {},
  refreshBadges: () => {},
});

const readKey = (id: string) => `gw-read-${id}`;
const NOTIF_KEY = "gw-notif-seen";
const num = (k: string) => Number(localStorage.getItem(k) || 0);

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const { ghost } = useGhostCtx();
  const toast = useToast();
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [crownId, setCrownId] = useState<string | null>(null);
  const [chatUnread, setChatUnread] = useState(0);
  const [notifUnread, setNotifUnread] = useState(0);

  const refreshBadges = useCallback(async () => {
    if (!ghost) return;
    const supabase = getSupabase();

    // unread chats: conversations whose latest incoming message is newer than the read stamp
    const { data: msgs } = await supabase
      .from("messages")
      .select("sender_id, created_at")
      .eq("recipient_id", ghost.id)
      .order("created_at", { ascending: false })
      .limit(200);
    const latest = new Map<string, number>();
    (msgs ?? []).forEach((m: { sender_id: string; created_at: string }) => {
      if (!latest.has(m.sender_id)) latest.set(m.sender_id, new Date(m.created_at).getTime());
    });
    let unread = 0;
    latest.forEach((t, id) => {
      if (t > num(readKey(id))) unread++;
    });
    setChatUnread(unread);

    // unread notifications: likes, replies and follows newer than the seen stamp
    const seen = num(NOTIF_KEY);
    const since = new Date(seen || 0).toISOString();
    const [likes, replies, follows] = await Promise.all([
      supabase
        .from("likes")
        .select("post_id, posts!inner(user_id)", { count: "exact", head: true })
        .eq("posts.user_id", ghost.id)
        .neq("user_id", ghost.id)
        .gt("created_at", since),
      supabase
        .from("posts")
        .select("id, parent:parent_id!inner(user_id)", { count: "exact", head: true })
        .eq("parent.user_id", ghost.id)
        .neq("user_id", ghost.id)
        .gt("created_at", since),
      supabase
        .from("follows")
        .select("follower_id", { count: "exact", head: true })
        .eq("followee_id", ghost.id)
        .gt("created_at", since),
    ]);
    setNotifUnread((likes.count ?? 0) + (replies.count ?? 0) + (follows.count ?? 0));

    const { data: lb } = await supabase.rpc("ghost_leaderboard", {
      since: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      lim: 1,
    });
    setCrownId((lb as { user_id: string }[] | null)?.[0]?.user_id ?? null);
  }, [ghost]);

  const markChatRead = useCallback(
    (otherId: string) => {
      localStorage.setItem(readKey(otherId), String(Date.now()));
      refreshBadges();
    },
    [refreshBadges],
  );

  const markNotifsSeen = useCallback(() => {
    localStorage.setItem(NOTIF_KEY, String(Date.now()));
    setNotifUnread(0);
  }, []);

  // presence
  useEffect(() => {
    if (!ghost) return;
    const supabase = getSupabase();
    const ch = supabase.channel("gw-presence", { config: { presence: { key: ghost.id } } });
    ch.on("presence", { event: "sync" }, () => {
      setOnline(new Set(Object.keys(ch.presenceState())));
    }).subscribe((status) => {
      if (status === "SUBSCRIBED") ch.track({ name: ghost.name, at: Date.now() });
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ghost]);

  // badges + incoming-message toasts
  useEffect(() => {
    if (!ghost) return;
    refreshBadges();
    const supabase = getSupabase();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const bump = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(refreshBadges, 400);
    };
    const ch = supabase
      .channel("gw-badges")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, async (p) => {
        const m = p.new as { sender_id: string; recipient_id: string; body: string };
        if (m.recipient_id === ghost.id && window.location.pathname !== `/chats/${m.sender_id}`) {
          const { data } = await supabase.from("profiles").select("display_name").eq("id", m.sender_id).maybeSingle();
          toast(`${data?.display_name ?? "Someone"}: ${m.body.slice(0, 40)}`, "info");
        }
        bump();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "follows" }, bump)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, bump)
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(ch);
    };
  }, [ghost, refreshBadges, toast]);

  return (
    <Ctx.Provider value={{ online, crownId, chatUnread, notifUnread, markChatRead, markNotifsSeen, refreshBadges }}>
      {children}
    </Ctx.Provider>
  );
}

export const useLive = () => useContext(Ctx);
