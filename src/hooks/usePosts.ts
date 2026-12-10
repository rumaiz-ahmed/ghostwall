"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";

export type Post = {
  id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
  parent_id: string | null;
  profiles: { display_name: string; avatar: string } | null;
};

// parentId: null = top-level posts, string = replies to that post, undefined = any
export type PostFilter = { parentId?: string | null; userId?: string; userIds?: string[]; replies?: boolean };

const SELECT = "*, profiles(display_name, avatar)";

export function usePosts(filter: PostFilter, ready = true, channelKey = "feed") {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loaded, setLoaded] = useState(false);
  const { parentId, userId } = filter;
  const userIds = filter.userIds;
  const onlyReplies = !!filter.replies;
  const idsKey = userIds ? userIds.join(",") : null;
  const asc = typeof parentId === "string";
  const limit = asc ? 200 : 50;

  const matches = useCallback(
    (p: Post) =>
      (parentId === undefined || p.parent_id === parentId) &&
      (!onlyReplies || p.parent_id !== null) &&
      (!userId || p.user_id === userId) &&
      (idsKey === null || idsKey.split(",").includes(p.user_id)),
    [parentId, userId, idsKey, onlyReplies],
  );

  useEffect(() => {
    if (!ready) return;
    const supabase = getSupabase();
    let active = true;
    setLoaded(false);

    if (idsKey !== null && idsKey === "") {
      setPosts([]);
      setLoaded(true);
      return;
    }
    let q = supabase.from("posts").select(SELECT);
    if (parentId === null) q = q.is("parent_id", null);
    else if (typeof parentId === "string") q = q.eq("parent_id", parentId);
    if (onlyReplies) q = q.not("parent_id", "is", null);
    if (userId) q = q.eq("user_id", userId);
    if (idsKey) q = q.in("user_id", idsKey.split(","));
    q.order("created_at", { ascending: asc })
      .limit(limit)
      .then(({ data }) => {
        if (!active) return;
        setPosts((cur) => {
          const map = new Map<string, Post>();
          [...cur, ...((data as unknown as Post[]) ?? [])].forEach((p) => map.set(p.id, p));
          const all = [...map.values()].filter(matches);
          all.sort((a, b) =>
            asc ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at),
          );
          return all.slice(0, limit);
        });
        setLoaded(true);
      });

    const channel = supabase
      .channel(`posts-${channelKey}-${parentId ?? "top"}-${userId ?? "all"}-${idsKey ? "f" : "x"}-${onlyReplies ? "r" : "p"}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, async (payload) => {
        const raw = payload.new as Post;
        if (!matches(raw)) return;
        const { data } = await supabase.from("posts").select(SELECT).eq("id", raw.id).maybeSingle();
        if (!active) return;
        const p = (data as unknown as Post) ?? { ...raw, profiles: null };
        setPosts((cur) => {
          if (cur.some((x) => x.id === p.id)) return cur;
          const next = asc ? [...cur, p] : [p, ...cur];
          return next.slice(asc ? -limit : 0, asc ? undefined : limit);
        });
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "posts" }, (payload) => {
        const id = (payload.old as { id?: string }).id;
        if (id) setPosts((cur) => cur.filter((p) => p.id !== id));
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [ready, parentId, userId, idsKey, onlyReplies, asc, limit, matches, channelKey]);

  return { posts, loaded };
}

export type Meta = { likes: number; replies: number; liked: boolean };

export function usePostMeta(ids: string[], myId?: string) {
  const [meta, setMeta] = useState<Record<string, Meta>>({});
  const key = ids.join(",");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    if (!ids.length) return;
    const supabase = getSupabase();
    const [likes, replies] = await Promise.all([
      supabase.from("likes").select("post_id, user_id").in("post_id", ids),
      supabase.from("posts").select("parent_id").in("parent_id", ids),
    ]);
    const m: Record<string, Meta> = {};
    ids.forEach((id) => (m[id] = { likes: 0, replies: 0, liked: false }));
    (likes.data ?? []).forEach((l: { post_id: string; user_id: string }) => {
      const x = m[l.post_id];
      if (x) {
        x.likes++;
        if (l.user_id === myId) x.liked = true;
      }
    });
    (replies.data ?? []).forEach((r: { parent_id: string }) => {
      const x = m[r.parent_id];
      if (x) x.replies++;
    });
    setMeta(m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, myId]);

  useEffect(() => {
    if (!myId) return;
    load();
    const supabase = getSupabase();
    const bump = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(load, 250);
    };
    const channel = supabase
      .channel(`meta-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, bump)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, bump)
      .subscribe();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      supabase.removeChannel(channel);
    };
  }, [load, myId]);

  const toggleLike = useCallback(
    async (postId: string) => {
      if (!myId) return;
      const cur = meta[postId] ?? { likes: 0, replies: 0, liked: false };
      setMeta((m) => ({
        ...m,
        [postId]: { ...cur, liked: !cur.liked, likes: cur.likes + (cur.liked ? -1 : 1) },
      }));
      const supabase = getSupabase();
      if (cur.liked) await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", myId);
      else await supabase.from("likes").insert({ post_id: postId, user_id: myId });
    },
    [meta, myId],
  );

  return { meta, toggleLike };
}
