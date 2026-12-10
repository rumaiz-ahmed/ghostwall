"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GhostProvider, useGhostCtx } from "@/context/Ghost";
import { Avatar } from "@/components/Avatar";

function Nav() {
  const path = usePathname();
  const { ghost } = useGhostCtx();
  const items = [
    { href: "/", label: "Home", icon: "🏠", match: (p: string) => p === "/" || p.startsWith("/post") },
    { href: "/chats", label: "Chats", icon: "💬", match: (p: string) => p.startsWith("/chats") },
    { href: "/games", label: "Games", icon: "🎮", match: (p: string) => p.startsWith("/games") },
    {
      href: ghost ? `/u/${ghost.id}` : "/",
      label: "Profile",
      icon: "👤",
      match: (p: string) => p.startsWith("/u/"),
    },
  ];
  return (
    <>
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-white/10 p-4 md:flex">
        <div>
          <Link href="/" className="mb-6 block px-3 text-2xl font-black tracking-tight text-white">
            Ghostwall <span className="text-accent">👻</span>
          </Link>
          <nav className="space-y-1">
            {items.map((i) => {
              const on = i.match(path);
              return (
                <Link
                  key={i.label}
                  href={i.href}
                  className={`flex items-center gap-4 rounded-full px-4 py-3 text-xl transition hover:bg-white/10 ${
                    on ? "font-black text-accent" : "font-medium text-zinc-200"
                  }`}
                >
                  <span>{i.icon}</span>
                  {i.label}
                </Link>
              );
            })}
          </nav>
        </div>
        {ghost && (
          <Link
            href={`/u/${ghost.id}`}
            className="flex items-center gap-3 rounded-full p-2 hover:bg-white/10"
          >
            <Avatar id={ghost.id} emoji={ghost.avatar} />
            <div className="min-w-0">
              <div className="truncate font-bold text-white">{ghost.name}</div>
              <div className="text-xs text-zinc-500">anonymous ghost</div>
            </div>
          </Link>
        )}
      </aside>

      {/* mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-white/10 bg-black/90 backdrop-blur md:hidden">
        {items.map((i) => {
          const on = i.match(path);
          return (
            <Link
              key={i.label}
              href={i.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${
                on ? "font-bold text-accent" : "text-zinc-400"
              }`}
            >
              <span className="text-xl">{i.icon}</span>
              {i.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <GhostProvider>
      <div className="mx-auto flex min-h-screen w-full max-w-5xl">
        <Suspense fallback={<div className="hidden w-64 shrink-0 md:block" />}>
          <Nav />
        </Suspense>
        <main className="min-h-screen w-full max-w-2xl flex-1 border-white/10 pb-20 md:border-r md:pb-0">
          <Suspense fallback={null}>{children}</Suspense>
        </main>
      </div>
    </GhostProvider>
  );
}

export function PageHeader({
  title,
  back,
  right,
}: {
  title: React.ReactNode;
  back?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-black/80 px-4 py-3 backdrop-blur">
      {back && (
        <Link href={back} className="rounded-full px-2 py-1 text-lg hover:bg-white/10">
          ←
        </Link>
      )}
      <h1 className="flex-1 truncate text-xl font-black text-white">{title}</h1>
      {right}
    </header>
  );
}
