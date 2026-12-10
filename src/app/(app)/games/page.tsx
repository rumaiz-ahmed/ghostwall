"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGhostCtx } from "@/context/Ghost";
import { PageHeader } from "@/components/Shell";
import { getSupabase } from "@/lib/supabase";
import { initialState, KINDS, type Game, type Kind } from "@/lib/games";

export default function GamesPage() {
  const { ghost } = useGhostCtx();
  const router = useRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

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
    setErr(null);
    const { data, error } = await getSupabase()
      .from("games")
      .insert({ kind, host_id: ghost.id, host_name: ghost.name, state: initialState(kind) })
      .select("id")
      .single();
    setBusy(false);
    if (error) setErr(error.message);
    else router.push(`/games/${data.id}`);
  }

  const mine = games.filter(
    (g) => g.status !== "finished" && (g.host_id === ghost?.id || g.guest_id === ghost?.id),
  );
  const open = games.filter((g) => g.status === "waiting" && g.host_id !== ghost?.id);
  const recent = games.filter((g) => g.status === "finished").slice(0, 8);

  const Row = ({ g, cta }: { g: Game; cta: string }) => (
    <Link
      href={`/games/${g.id}`}
      className="flex items-center gap-3 border-b border-white/10 px-4 py-3 hover:bg-white/[0.03]"
    >
      <span className="text-2xl">{KINDS[g.kind].icon}</span>
      <div className="min-w-0 flex-1">
        <div className="font-bold text-white">{KINDS[g.kind].title}</div>
        <div className="truncate text-sm text-zinc-500">
          {g.host_name}
          {g.guest_name ? ` vs ${g.guest_name}` : " is waiting for an opponent"}
        </div>
      </div>
      <span className="rounded-full border border-accent/50 px-3 py-1 text-sm font-bold text-accent">
        {cta}
      </span>
    </Link>
  );

  return (
    <>
      <PageHeader title="Games" />
      <section className="grid gap-3 p-4 sm:grid-cols-2">
        {(Object.keys(KINDS) as Kind[]).map((k) => (
          <button
            key={k}
            onClick={() => create(k)}
            disabled={!ghost || busy}
            className="rounded-3xl border border-accent/30 bg-accent/[0.04] p-5 text-left transition hover:border-accent active:scale-[0.98] disabled:opacity-50"
          >
            <div className="text-4xl">{KINDS[k].icon}</div>
            <div className="mt-2 text-xl font-black text-white">{KINDS[k].title}</div>
            <div className="text-sm text-zinc-400">{KINDS[k].blurb}</div>
            <div className="mt-3 text-sm font-bold text-accent">+ Start a game</div>
          </button>
        ))}
      </section>
      {err && <p className="px-4 text-sm text-red-400">{err}</p>}

      {mine.length > 0 && (
        <>
          <h2 className="px-4 pt-4 pb-2 text-sm font-bold tracking-widest text-zinc-500 uppercase">Your games</h2>
          {mine.map((g) => <Row key={g.id} g={g} cta="Resume" />)}
        </>
      )}
      <h2 className="px-4 pt-4 pb-2 text-sm font-bold tracking-widest text-zinc-500 uppercase">Open games</h2>
      {open.length === 0 && <p className="px-4 pb-4 text-zinc-500">No open games. Start one and wait for a challenger.</p>}
      {open.map((g) => <Row key={g.id} g={g} cta="Join" />)}
      {recent.length > 0 && (
        <>
          <h2 className="px-4 pt-4 pb-2 text-sm font-bold tracking-widest text-zinc-500 uppercase">Recently finished</h2>
          {recent.map((g) => <Row key={g.id} g={g} cta="View" />)}
        </>
      )}
    </>
  );
}
