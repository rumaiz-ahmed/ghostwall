"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Take = { id: string; statement: string };
type Choice = "agree" | "disagree";
type Vote = { user_id: string; choice: Choice };

export function HotTake({
  ghostId,
  big = false,
  ready = true,
}: {
  ghostId?: string;
  big?: boolean;
  ready?: boolean;
}) {
  const [take, setTake] = useState<Take | null>(null);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const loadVotes = useCallback(async (takeId: string) => {
    const { data } = await getSupabase()
      .from("votes")
      .select("user_id, choice")
      .eq("take_id", takeId);
    setVotes((data as Vote[]) ?? []);
  }, []);

  const loadTake = useCallback(async () => {
    const { data } = await getSupabase()
      .from("hot_takes")
      .select("id, statement")
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();
    const t = (data as Take | null) ?? null;
    setTake((cur) => (cur?.id === t?.id ? cur : t));
    if (t) loadVotes(t.id);
    else setVotes([]);
  }, [loadVotes]);

  useEffect(() => {
    if (!ready) return;
    loadTake();
    const supabase = getSupabase();
    const channel = supabase
      .channel(`hot-take-${big ? "screen" : "phone"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "hot_takes" }, () => loadTake())
      .on("postgres_changes", { event: "*", schema: "public", table: "votes" }, () => {
        setTake((t) => {
          if (t) loadVotes(t.id);
          return t;
        });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [ready, big, loadTake, loadVotes]);

  async function vote(choice: Choice) {
    if (!take || !ghostId) return;
    setErr(null);
    // optimistic
    setVotes((vs) => [...vs.filter((v) => v.user_id !== ghostId), { user_id: ghostId, choice }]);
    const { error } = await getSupabase()
      .from("votes")
      .upsert({ take_id: take.id, user_id: ghostId, choice }, { onConflict: "take_id,user_id" });
    if (error) {
      setErr(error.message);
      loadVotes(take.id);
    }
  }

  const agree = votes.filter((v) => v.choice === "agree").length;
  const disagree = votes.length - agree;
  const total = votes.length;
  const agreePct = total ? Math.round((agree / total) * 100) : 50;
  const mine = votes.find((v) => v.user_id === ghostId)?.choice;

  if (!take) {
    return <p className={`text-zinc-500 ${big ? "text-4xl" : "text-sm"}`}>Waiting for a hot take…</p>;
  }

  return (
    <section
      className={`rounded-3xl border border-accent/30 bg-accent/[0.04] ${big ? "p-12" : "p-5"}`}
    >
      <div className={`font-bold tracking-widest text-accent uppercase ${big ? "text-2xl" : "text-xs"}`}>
        🔥 Hot take
      </div>
      <h2
        key={take.id}
        className={`gw-in mt-2 font-black text-white ${big ? "text-7xl leading-[1.05]" : "text-2xl leading-tight"}`}
      >
        {take.statement}
      </h2>

      {!big && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {(["agree", "disagree"] as const).map((c) => (
            <button
              key={c}
              onClick={() => vote(c)}
              disabled={!ghostId}
              className={`rounded-2xl py-4 text-lg font-black uppercase transition active:scale-95 disabled:opacity-40 ${
                mine === c
                  ? "bg-accent text-black"
                  : "border border-white/20 text-white hover:border-accent"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className={big ? "mt-12" : "mt-4"}>
        <div className={`flex justify-between font-black ${big ? "text-6xl" : "text-lg"}`}>
          <span className="text-accent">{agreePct}% agree</span>
          <span className="text-fuchsia-400">{100 - agreePct}%</span>
        </div>
        <div className={`mt-2 flex overflow-hidden rounded-full bg-fuchsia-500/80 ${big ? "h-16" : "h-3"}`}>
          <div
            className="bg-accent transition-[width] duration-700 ease-out"
            style={{ width: `${agreePct}%` }}
          />
        </div>
        <div className={`mt-2 flex justify-between text-zinc-400 ${big ? "text-3xl" : "text-xs"}`}>
          <span>{agree} agree</span>
          <span>{total} votes</span>
          <span>{disagree} disagree</span>
        </div>
      </div>
      {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
    </section>
  );
}
