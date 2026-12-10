"use client";

import { useGhost } from "@/hooks/useGhost";
import { Feed } from "@/components/Feed";
import { Composer } from "@/components/Composer";
import { HotTake } from "@/components/HotTake";
import { Logo } from "@/components/Logo";

export default function Home() {
  const { ghost, error } = useGhost();

  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-4 py-6">
      <header className="flex items-center justify-between">
        <Logo />
        <span className="rounded-full border border-accent/40 px-3 py-1 text-sm font-semibold text-accent">
          {ghost ? ghost.name : "…"}
        </span>
      </header>

      {error && (
        <p className="rounded-xl border border-red-500/40 p-3 text-sm text-red-400">
          Couldn&apos;t join: {error}
        </p>
      )}

      <HotTake ghostId={ghost?.id} ready={!!ghost} />

      {ghost && <Composer ghost={ghost} />}
      <Feed ready={!!ghost} />
    </main>
  );
}
