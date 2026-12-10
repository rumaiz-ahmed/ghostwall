"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { Composer } from "@/components/Composer";
import { PostList } from "@/components/PostList";
import { getSupabase } from "@/lib/supabase";
import { usePosts, type Post } from "@/hooks/usePosts";

export default function ThreadPage() {
  const { id } = useParams<{ id: string }>();
  const { ghost } = useGhostCtx();
  const [root, setRoot] = useState<Post | null>(null);
  const [missing, setMissing] = useState(false);
  const { posts: replies, loaded } = usePosts({ parentId: id }, !!ghost, "thread");

  useEffect(() => {
    if (!ghost) return;
    getSupabase()
      .from("posts")
      .select("*, profiles(display_name, avatar)")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setRoot(data as unknown as Post);
        else setMissing(true);
      });
  }, [ghost, id]);

  return (
    <>
      <PageHeader title="Thread" back={root?.parent_id ? `/post/${root.parent_id}` : "/"} />
      {missing && <p className="p-8 text-center text-zinc-500">This post doesn&apos;t exist (or was deleted).</p>}
      {root && <PostList posts={[root]} focusId={root.id} />}
      {root && ghost && (
        <Composer ghost={ghost} parentId={root.id} placeholder="Post your reply" cta="Reply" />
      )}
      {root && <PostList posts={replies} loaded={loaded} empty="No replies yet. Start the thread." />}
    </>
  );
}
