"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, Keyboard, Lightning, Ghost, SquaresFour } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";
import { PageHeader } from "@/components/Shell";
import { getSupabase } from "@/lib/supabase";
import { initialState, KINDS, type Game, type Kind } from "@/lib/games";

const SOLO = [
  { href: "/games/reaction", title: "Reaction Race", blurb: "Solo. Fastest tap wins.", icon: Lightning, color: "#38bdf8" },
  { href: "/games/memory", title: "Memory Match", blurb: "Solo. Fewest moves wins.", icon: SquaresFour, color: "#f472b6" },
  { href: "/games/whack", title: "Whack-a-Ghost", blurb: "Solo. 30 seconds, dodge bombs.", icon: Ghost, color: "#a3e635" },
  { href: "/games/typing", title: "Typing Sprint", blurb: "Solo. Highest WPM wins.", icon: Keyboard, color: "#fb923c" },
];

export default function GamesPage() {
  const { ghost } = useGhostCtx();
  const router = useRouter();
  const toast = useToast();
  const [games, setGames] = useState<Game[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    const { data } = await getSupabase()
      .from("games")
      .select("*")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(60);
    setGames((data as Game[]) ?? []);
  }, []);

  useEffect(() => {
    if (!ghost) return;
    load();
    const supabase = getSupabase();
    const ch = supabase
      .channel("games-lobby")
      .on("postgres_changes", { event: "*", schema: "public", table: "games" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [ghost, load]);

  async function create(kind: Kind) {
    if (!ghost || busy) return;
    setBusy(true);
    const { data, error } = await getSupabase()
      .from("games")
      .insert({ kind, host_id: ghost.id, host_name: ghost.name, state: initialState(kind) })
      .select("id")
      .single();
    setBusy(false);
    if (error) toast(error.message, "error");
    else router.push(`/games/${data.id}`);
  }

  const mine = games.filter((g) => g.status !== "finished" && (g.host_id === ghost?.id || g.guest_id === ghost?.id));
  const open = games.filter((g) => g.status === "waiting" && g.host_id !== ghost?.id);
  const recent = games.filter((g) => g.status === "finished").slice(0, 8);

  const Row = ({ g, cta }: { g: Game; cta: string }) => {
    const K = KINDS[g.kind];
    return (
      <motion.div layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}>
        <Link href={`/games/${g.id}`} className="flex items-center gap-3 border-b border-white/10 px-4 py-3 hover:bg-white/[0.03]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: `${K.color}1f`, color: K.color }}>
            <K.icon size={24} weight="bold" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-white">{K.title}</div>
            <div className="truncate text-sm text-zinc-500">
              {g.host_name}
              {g.guest_name ? ` vs ${g.guest_name}` : " is waiting for an opponent"}
            </div>
          </div>
          <span className="flex items-center gap-1 rounded-full border border-accent/50 px-3 py-1 text-sm font-bold text-accent">
            {cta} <ArrowRight size={14} weight="bold" />
          </span>
        </Link>
      </motion.div>
    );
  };

  const H = ({ children }: { children: React.ReactNode }) => (
    <h2 className="px-4 pt-5 pb-2 text-sm font-bold tracking-widest text-zinc-500 uppercase">{children}</h2>
  );

  return (
    <>
      <PageHeader title="Games" />
      <section className="grid gap-3 p-4 sm:grid-cols-2">
        {(Object.keys(KINDS) as Kind[]).map((k, i) => {
          const K = KINDS[k];
          return (
            <motion.button
              key={k}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07, type: "spring", stiffness: 300, damping: 24 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => create(k)}
              disabled={!ghost || busy}
              className="rounded-3xl border p-5 text-left disabled:opacity-50"
              style={{ borderColor: `${K.color}55`, background: `linear-gradient(135deg, ${K.color}14, transparent)` }}
            >
              <K.icon size={38} weight="duotone" style={{ color: K.color }} />
              <div className="mt-2 text-xl font-black text-white">{K.title}</div>
              <div className="text-sm text-zinc-400">{K.blurb}</div>
              <div className="mt-3 text-sm font-bold" style={{ color: K.color }}>+ Start a game</div>
            </motion.button>
          );
        })}
        {SOLO.map((g, i) => (
          <motion.div
            key={g.href}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.21 + i * 0.05, type: "spring", stiffness: 300, damping: 24 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
          >
            <Link href={g.href} className="block h-full rounded-3xl border p-5"
              style={{ borderColor: `${g.color}66`, background: `linear-gradient(135deg, ${g.color}14, transparent)` }}>
              <g.icon size={38} weight="duotone" style={{ color: g.color }} />
              <div className="mt-2 text-xl font-black text-white">{g.title}</div>
              <div className="text-sm text-zinc-400">{g.blurb}</div>
              <div className="mt-3 text-sm font-bold" style={{ color: g.color }}>Play now →</div>
            </Link>
          </motion.div>
        ))}
      </section>

      {mine.length > 0 && (<><H>Your games</H>{mine.map((g) => <Row key={g.id} g={g} cta="Resume" />)}</>)}
      <H>Open games</H>
      {open.length === 0 && <p className="px-4 pb-4 text-zinc-500">No open games. Start one and wait for a challenger.</p>}
      {open.map((g) => <Row key={g.id} g={g} cta="Join" />)}
      {recent.length > 0 && (<><H>Recently finished</H>{recent.map((g) => <Row key={g.id} g={g} cta="View" />)}</>)}
    </>
  );
}
