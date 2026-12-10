"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { timeAgo } from "@/lib/time";
import type { Meta, Post } from "@/hooks/usePosts";

export function PostCard({
  post,
  meta,
  now,
  onLike,
  big = false,
}: {
  post: Post;
  meta?: Meta;
  now: number;
  onLike?: (id: string) => void;
  big?: boolean;
}) {
  const router = useRouter();
  const name = post.profiles?.display_name ?? post.display_name;
  const m = meta ?? { likes: 0, replies: 0, liked: false };
  return (
    <article
      onClick={() => router.push(`/post/${post.id}`)}
      className="gw-in flex cursor-pointer gap-3 border-b border-white/10 px-4 py-3 transition hover:bg-white/[0.03]"
    >
      <Link href={`/u/${post.user_id}`} onClick={(e) => e.stopPropagation()}>
        <Avatar id={post.user_id} emoji={post.profiles?.avatar} size={big ? 56 : 44} />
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
          <span className="shrink-0 text-zinc-500">· {timeAgo(post.created_at, now)}</span>
        </div>
        {post.parent_id && <div className="text-xs text-zinc-500">replying in a thread</div>}
        <p className="mt-0.5 break-words whitespace-pre-wrap text-white">{post.body}</p>
        <div className="mt-2 flex gap-8 text-sm text-zinc-500">
          <Link
            href={`/post/${post.id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 hover:text-accent"
          >
            💬 {m.replies}
          </Link>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onLike?.(post.id);
            }}
            className={`flex items-center gap-1.5 transition active:scale-125 ${
              m.liked ? "text-pink-400" : "hover:text-pink-400"
            }`}
          >
            {m.liked ? "❤️" : "🤍"} {m.likes}
          </button>
        </div>
      </div>
    </article>
  );
}
