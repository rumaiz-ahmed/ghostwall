"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ChatCircle, Crown, Heart, LinkSimple, Trash } from "@phosphor-icons/react";
import { Avatar } from "@/components/Avatar";
import { RichText } from "@/components/RichText";
import { useLive } from "@/context/Live";
import { useToast } from "@/context/Toast";
import { getSupabase } from "@/lib/supabase";
import { timeAgo } from "@/lib/time";
import type { Meta, Post } from "@/hooks/usePosts";

export function PostCard({
  post,
  meta,
  now,
  myId,
  onLike,
  onDeleted,
  focus = false,
}: {
  post: Post;
  meta?: Meta;
  now: number;
  myId?: string;
  onLike?: (id: string) => void;
  onDeleted?: (id: string) => void;
  focus?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const { online, crownId } = useLive();
  const [confirm, setConfirm] = useState(false);
  const name = post.profiles?.display_name ?? post.display_name;
  const m = meta ?? { likes: 0, replies: 0, liked: false };
  const mine = myId === post.user_id;

  async function del(e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 2500);
      return;
    }
    const { error } = await getSupabase().from("posts").delete().eq("id", post.id);
    if (error) toast(error.message, "error");
    else {
      toast("Post deleted", "success");
      onDeleted?.(post.id);
    }
  }

  async function share(e: React.MouseEvent) {
    e.stopPropagation();
    await navigator.clipboard?.writeText(`${location.origin}/post/${post.id}`);
    toast("Link copied", "success");
  }

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: -16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      onClick={() => !focus && router.push(`/post/${post.id}`)}
      className={`flex gap-3 border-b border-white/10 px-4 py-3 transition-colors ${
        focus ? "" : "cursor-pointer hover:bg-white/[0.025]"
      }`}
    >
      <Link href={`/u/${post.user_id}`} onClick={(e) => e.stopPropagation()}>
        <Avatar id={post.user_id} emoji={post.profiles?.avatar} size={focus ? 52 : 44} online={online.has(post.user_id)} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 text-sm">
          <Link
            href={`/u/${post.user_id}`}
            onClick={(e) => e.stopPropagation()}
            className="truncate font-bold text-white hover:underline"
          >
            {name}
          </Link>
          {crownId === post.user_id && (
            <Crown size={15} weight="fill" className="shrink-0 self-center text-amber-300" aria-label="Ghost of the day" />
          )}
          <span className="shrink-0 text-zinc-500">· {timeAgo(post.created_at, now)}</span>
        </div>
        {post.parent_id && !focus && (
          <div className="text-xs text-zinc-500">
            replying in a{" "}
            <Link
              href={`/post/${post.parent_id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-accent hover:underline"
            >
              thread
            </Link>
          </div>
        )}
        <p className={`mt-0.5 break-words whitespace-pre-wrap text-white ${focus ? "text-xl" : ""}`}>
          <RichText body={post.body} />
        </p>
        <div className="mt-2 -ml-2 flex items-center gap-1 text-sm text-zinc-500">
          <Link
            href={`/post/${post.id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 rounded-full px-2 py-1.5 transition hover:bg-sky-500/10 hover:text-sky-400"
          >
            <ChatCircle size={19} />
            {m.replies}
          </Link>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={(e) => {
              e.stopPropagation();
              onLike?.(post.id);
            }}
            className={`flex items-center gap-1.5 rounded-full px-2 py-1.5 transition ${
              m.liked ? "text-pink-500" : "hover:bg-pink-500/10 hover:text-pink-400"
            }`}
          >
            <motion.span
              key={String(m.liked)}
              initial={m.liked ? { scale: 0.4 } : false}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 600, damping: 12 }}
              className="inline-flex"
            >
              <Heart size={19} weight={m.liked ? "fill" : "regular"} />
            </motion.span>
            {m.likes}
          </motion.button>
          <button
            onClick={share}
            className="flex items-center gap-1.5 rounded-full px-2 py-1.5 transition hover:bg-accent/10 hover:text-accent"
          >
            <LinkSimple size={19} />
          </button>
          {mine && (
            <button
              onClick={del}
              className={`ml-auto flex items-center gap-1.5 rounded-full px-2 py-1.5 transition ${
                confirm ? "bg-red-500/15 text-red-400" : "hover:bg-red-500/10 hover:text-red-400"
              }`}
            >
              <Trash size={19} />
              {confirm && <span className="text-xs font-bold">Sure?</span>}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
