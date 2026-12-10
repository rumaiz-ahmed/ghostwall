"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { PostList } from "@/components/PostList";
import { Avatar } from "@/components/Avatar";
import { getSupabase } from "@/lib/supabase";
import { AVATARS } from "@/lib/avatar";
import { usePosts } from "@/hooks/usePosts";

type Profile = { id: string; display_name: string; avatar: string; created_at: string };

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { ghost, setAvatar } = useGhostCtx();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [missing, setMissing] = useState(false);
  const [picking, setPicking] = useState(false);
  const { posts, loaded } = usePosts({ userId: id }, !!ghost, "profile");
  const mine = ghost?.id === id;

  useEffect(() => {
    if (!ghost) return;
    getSupabase()
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => (data ? setProfile(data as Profile) : setMissing(true)));
  }, [ghost, id]);

  const avatar = mine ? ghost?.avatar : profile?.avatar;

  return (
    <>
      <PageHeader title={profile?.display_name ?? "Profile"} back="/" />
      {missing && <p className="p-8 text-center text-zinc-500">No such ghost.</p>}
      {profile && (
        <section className="border-b border-white/10 p-6">
          <div className="flex items-center gap-4">
            <Avatar id={profile.id} emoji={avatar} size={88} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-2xl font-black text-white">{profile.display_name}</h2>
              <p className="text-sm text-zinc-500">
                Anonymous ghost · {loaded ? posts.length : "…"} posts
              </p>
            </div>
            {mine ? (
              <button
                onClick={() => setPicking((v) => !v)}
                className="rounded-full border border-white/30 px-4 py-1.5 text-sm font-bold text-white hover:bg-white/10"
              >
                Change avatar
              </button>
            ) : (
              <Link
                href={`/chats/${profile.id}`}
                className="rounded-full bg-accent px-5 py-2 font-bold text-black"
              >
                💬 Message
              </Link>
            )}
          </div>
          {mine && picking && (
            <div className="mt-4 grid grid-cols-8 gap-2">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  onClick={() => {
                    setAvatar(a);
                    setPicking(false);
                  }}
                  className={`rounded-xl py-2 text-2xl hover:bg-white/10 ${a === avatar ? "bg-white/15" : ""}`}
                >
                  {a}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      <PostList posts={posts} loaded={loaded} empty="No posts yet." />
    </>
  );
}
