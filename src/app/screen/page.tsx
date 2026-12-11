"use client";

import { QRCodeSVG } from "qrcode.react";
import { env } from "@/env";
import { getSupabase } from "@/lib/supabase";
import { useGhost } from "@/hooks/useGhost";
import { Feed } from "@/components/Feed";
import { HotTake } from "@/components/HotTake";
import { GithubLogo } from "@phosphor-icons/react";
import { Logo } from "@/components/Logo";
import { motion } from "motion/react";
import { ArrowRight } from "@phosphor-icons/react";

export default function ScreenPage() {
  const { ghost, error } = useGhost();

  async function nextTake() {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("hot_takes")
      .select("id, is_active")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
    if (!data?.length) return;
    const i = data.findIndex((t) => t.is_active);
    const next = data[(i + 1) % data.length];
    // activate the next one first so there's never a gap, then deactivate the rest
    await supabase.from("hot_takes").update({ is_active: true }).eq("id", next.id);
    await supabase.from("hot_takes").update({ is_active: false }).neq("id", next.id);
  }

  return (
    <>
    <a href="https://github.com/rumaiz-ahmed/ghostwall" target="_blank" rel="noopener noreferrer" className="fixed top-4 right-5 z-30 flex items-center gap-2 rounded-full border border-white/20 bg-black/60 px-4 py-2 text-sm font-bold text-white backdrop-blur hover:border-accent"><GithubLogo size={20} weight="fill" /> Open source on GitHub</a>
    <main className="grid h-screen grid-cols-[22%_1fr_28%] gap-10 overflow-hidden p-10">
      <aside className="flex flex-col items-center justify-center gap-8 text-center">
        <Logo big />
        <div className="rounded-3xl bg-white p-5">
          <QRCodeSVG value={env.NEXT_PUBLIC_SITE_URL} size={320} />
        </div>
        <p className="text-4xl font-black text-accent">Scan to join Ghostwall</p>
        <p className="text-xl break-all text-zinc-500">{env.NEXT_PUBLIC_SITE_URL}</p>
        {error && <p className="text-red-400">{error}</p>}
      </aside>

      <section className="flex flex-col justify-center">
        <HotTake big ready={!!ghost} />
      </section>

      <aside className="flex min-h-0 flex-col">
        <div className="mb-4 text-2xl font-bold tracking-widest text-zinc-500 uppercase">Live wall</div>
        <div className="min-h-0 flex-1 overflow-hidden">
          <Feed big ready={!!ghost} />
        </div>
      </aside>

      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={nextTake}
        className="fixed right-4 bottom-4 flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-1.5 text-sm text-zinc-400 opacity-40 transition hover:opacity-100"
      >
        Next take <ArrowRight size={14} weight="bold" />
      </motion.button>
    </main>
    <div className="fixed bottom-4 left-10 z-30 text-sm font-bold tracking-widest text-emerald-300 uppercase">Supabase Builder Day · Dec 10, 2026 · Built to show off Supabase</div>
    </>
  );
}
