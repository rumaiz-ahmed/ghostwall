"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChatCircle, PencilSimple, UserMinus, UserPlus } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useLive } from "@/context/Live";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { PostList } from "@/components/PostList";
import { Avatar } from "@/components/Avatar";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { getSupabase } from "@/lib/supabase";
import { AVATARS } from "@/lib/avatar";
import { usePosts } from "@/hooks/usePosts";
import { useFollows } from "@/hooks/useFollows";

type Profile = { id: string; display_name: string; avatar: string; bio: string; created_at: string };

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { ghost, setAvatar } = useGhostCtx();
  const { online } = useLive();
  const toast = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [missing, setMissing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");
  const [tab, setTab] = useState<"Posts" | "Replies">("Posts");
  const [counts, setCounts] = useState({ followers: 0, following: 0 });
  const mine = ghost?.id === id;
  const { ids: following, toggle } = useFollows(ghost?.id);
  const isFollowing = following?.includes(id) ?? false;

  const postsQ = usePosts({ userId: id, parentId: null }, !!ghost && tab === "Posts", "profile");
  const repliesQ = usePosts({ userId: id, replies: true }, !!ghost && tab === "Replies", "profile-r");
  const cur = tab === "Posts" ? postsQ : repliesQ;

  useEffect(() => {
    if (!ghost) return;
    const supabase = getSupabase();
    supabase.from("profiles").select("*").eq("id", id).maybeSingle().then(({ data }) => {
      if (data) {
        setProfile(data as Profile);
        setBio((data as Profile).bio ?? "");
      } else setMissing(true);
    });
  }, [ghost, id]);

  useEffect(() => {
    if (!ghost) return;
    const supabase = getSupabase();
    const load = async () => {
      const [a, b] = await Promise.all([
        supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("followee_id", id),
        supabase.from("follows").select("followee_id", { count: "exact", head: true }).eq("follower_id", id),
      ]);
      setCounts({ followers: a.count ?? 0, following: b.count ?? 0 });
    };
    load();
    const ch = supabase
      .channel(`follows-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "follows" }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ghost, id]);

  async function saveBio() {
    const text = bio.trim().slice(0, 160);
    const { error } = await getSupabase().from("profiles").update({ bio: text }).eq("id", id);
    if (error) toast(error.message, "error");
    else {
      setProfile((p) => (p ? { ...p, bio: text } : p));
      setEditing(false);
      toast("Bio saved", "success");
    }
  }

  const avatar = mine ? ghost?.avatar : profile?.avatar;

  return (
    <>
      <PageHeader title={profile?.display_name ?? "Profile"} back="/" />
      {missing && <p className="p-8 text-center text-zinc-500">No such ghost.</p>}
      {profile && (
        <section className="relative border-b border-white/10">
          <div className="h-28 bg-gradient-to-br from-accent/30 via-fuchsia-500/20 to-transparent" />
          <div className="px-5 pb-5">
            <div className="-mt-12 flex items-end justify-between">
              <div className="rounded-full border-4 border-black">
                <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
                  <Avatar id={profile.id} emoji={avatar} size={88} online={online.has(profile.id)} />
                </motion.div>
              </div>
              {mine ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => setPicking((v) => !v)}
                    className="rounded-full border border-white/30 px-4 py-1.5 text-sm font-bold text-white hover:bg-white/10"
                  >
                    Avatar
                  </button>
                  <button
                    onClick={() => setEditing((v) => !v)}
                    className="flex items-center gap-1.5 rounded-full border border-white/30 px-4 py-1.5 text-sm font-bold text-white hover:bg-white/10"
                  >
                    <PencilSimple size={16} /> Bio
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    href={`/chats/${profile.id}`}
                    className="flex items-center gap-1.5 rounded-full border border-white/30 px-4 py-2 text-sm font-bold text-white hover:bg-white/10"
                  >
                    <ChatCircle size={18} weight="bold" /> Message
                  </Link>
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={async () => {
                      const now = await toggle(profile.id);
                      toast(now ? `Following ${profile.display_name}` : "Unfollowed", "success");
                    }}
                    className={`flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-black ${
                      isFollowing ? "border border-white/30 text-white" : "bg-accent text-black"
                    }`}
                  >
                    {isFollowing ? <UserMinus size={18} weight="bold" /> : <UserPlus size={18} weight="bold" />}
                    {isFollowing ? "Following" : "Follow"}
                  </motion.button>
                </div>
              )}
            </div>

            <h2 className="mt-3 text-2xl font-black text-white">{profile.display_name}</h2>
            <p className="text-sm text-zinc-500">Anonymous ghost{online.has(profile.id) ? " · online now" : ""}</p>
            {profile.bio && !editing && <p className="mt-2 text-white">{profile.bio}</p>}

            <AnimatePresence>
              {mine && editing && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, 160))}
                    rows={2}
                    placeholder="Write a short bio (160 chars)"
                    className="mt-3 w-full resize-none rounded-2xl border border-white/15 bg-white/[0.04] p-3 text-white outline-none focus:border-accent"
                  />
                  <button onClick={saveBio} className="mt-2 rounded-full bg-accent px-5 py-1.5 text-sm font-black text-black">
                    Save
                  </button>
                </motion.div>
              )}
              {mine && picking && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 grid grid-cols-8 gap-2">
                    {AVATARS.map((a) => (
                      <motion.button
                        key={a}
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.85 }}
                        onClick={() => {
                          setAvatar(a);
                          setPicking(false);
                        }}
                        className={`rounded-xl py-2 text-2xl ${a === avatar ? "bg-white/15" : "hover:bg-white/10"}`}
                      >
                        {a}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-3 flex gap-5 text-sm text-zinc-400">
              <span><b className="text-white"><AnimatedNumber value={counts.following} /></b> Following</span>
              <span><b className="text-white"><AnimatedNumber value={counts.followers} /></b> Followers</span>
            </div>
          </div>
        </section>
      )}

      <div className="flex border-b border-white/10">
        {(["Posts", "Replies"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`relative flex-1 py-3 text-sm font-bold ${tab === t ? "text-white" : "text-zinc-500 hover:bg-white/5"}`}
          >
            {t}
            {tab === t && (
              <motion.span
                layoutId="profile-tab"
                className="absolute inset-x-1/3 bottom-0 h-1 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        ))}
      </div>
      <PostList posts={cur.posts} loaded={cur.loaded} empty={tab === "Posts" ? "No posts yet." : "No replies yet."} />
    </>
  );
}
