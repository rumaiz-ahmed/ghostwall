"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Bell,
  ChatCircle,
  Crown,
  GithubLogo,
  Star,
  GameController,
  Ghost,
  House,
  MagnifyingGlass,
  User,
  type Icon,
} from "@phosphor-icons/react";
import { GhostProvider, useGhostCtx } from "@/context/Ghost";
import { ToastProvider } from "@/context/Toast";
import { LiveProvider, useLive } from "@/context/Live";
import { Avatar } from "@/components/Avatar";
import { Rail } from "@/components/Rail";
import { ProfileEditor } from "@/components/ProfileEditor";

type Item = {
  href: string;
  label: string;
  icon: Icon;
  match: (p: string) => boolean;
  badge?: number;
  desktopOnly?: boolean;
};

function useItems(): Item[] {
  const { ghost } = useGhostCtx();
  const { chatUnread, notifUnread } = useLive();
  return [
    { href: "/", label: "Home", icon: House, match: (p) => p === "/" || p.startsWith("/post") },
    { href: "/ghosts", label: "Ghosts", icon: Crown, match: (p) => p.startsWith("/ghosts"), desktopOnly: true },
    { href: "/search", label: "Search", icon: MagnifyingGlass, match: (p) => p.startsWith("/search") },
    { href: "/notifications", label: "Alerts", icon: Bell, match: (p) => p.startsWith("/notifications"), badge: notifUnread },
    { href: "/chats", label: "Chats", icon: ChatCircle, match: (p) => p.startsWith("/chats"), badge: chatUnread },
    { href: "/games", label: "Games", icon: GameController, match: (p) => p.startsWith("/games") },
    { href: ghost ? `/u/${ghost.id}` : "/", label: "Profile", icon: User, match: (p) => p.startsWith("/u/") },
  ];
}

function Badge({ n }: { n?: number }) {
  return (
    <AnimatePresence>
      {!!n && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className="absolute -top-1 -right-2 flex min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-black text-black"
        >
          {n > 9 ? "9+" : n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function Nav() {
  const path = usePathname();
  const { ghost } = useGhostCtx();
  const items = useItems();
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-20 shrink-0 flex-col justify-between border-r border-white/10 p-3 md:flex xl:w-64 xl:p-4">
        <div>
          <Link href="/" className="mb-5 flex items-center gap-2 px-3 py-2 text-2xl font-black tracking-tight text-white">
            <Ghost size={30} weight="fill" className="text-accent" />
            <span className="hidden xl:inline">Ghostwall</span>
          </Link>
          <nav className="space-y-1">
            {items.map((i) => {
              const on = i.match(path);
              return (
                <Link
                  key={i.label}
                  href={i.href}
                  className={`relative flex items-center gap-4 rounded-full px-4 py-3 text-lg transition-colors hover:bg-white/5 ${
                    on ? "font-black text-accent" : "font-medium text-zinc-300"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-accent/10"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">
                    <i.icon size={26} weight={on ? "fill" : "regular"} />
                    <Badge n={i.badge} />
                  </span>
                  <span className="relative hidden xl:inline">{i.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
        {ghost && (
          <Link href={`/u/${ghost.id}`} className="flex items-center gap-3 rounded-full p-2 hover:bg-white/5">
            <Avatar id={ghost.id} emoji={ghost.avatar} online />
            <div className="hidden min-w-0 xl:block">
              <div className="truncate font-bold text-white">{ghost.name}</div>
              <div className="text-xs text-zinc-500">anonymous ghost</div>
            </div>
          </Link>
        )}
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/10 bg-black/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        {items.filter((i) => !i.desktopOnly).map((i) => {
          const on = i.match(path);
          return (
            <Link key={i.label} href={i.href} className="relative flex flex-1 items-center justify-center py-3">
              {on && (
                <motion.span
                  layoutId="nav-dot"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-accent"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <motion.span whileTap={{ scale: 0.8 }} className={`relative ${on ? "text-accent" : "text-zinc-400"}`}>
                <i.icon size={26} weight={on ? "fill" : "regular"} />
                <Badge n={i.badge} />
              </motion.span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function OnboardingGate() {
  const { ghost } = useGhostCtx();
  return <AnimatePresence>{ghost && !ghost.onboarded && <ProfileEditor mode="create" />}</AnimatePresence>;
}

function Page({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <motion.div
      key={path}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <GhostProvider>
      <ToastProvider>
        <LiveProvider>
          <OnboardingGate />
          <div className="mx-auto flex min-h-screen w-full max-w-6xl">
            <Suspense fallback={<div className="hidden w-20 shrink-0 md:block xl:w-64" />}>
              <Nav />
            </Suspense>
            <main className="min-h-screen w-full max-w-2xl flex-1 overflow-x-hidden pb-20 md:border-r md:border-white/10 md:pb-0">
              <Suspense fallback={null}>
                <Page>{children}</Page>
              </Suspense>
            </main>
            <Suspense fallback={null}>
              <Rail />
            </Suspense>
          </div>
        </LiveProvider>
      </ToastProvider>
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
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-black/75 px-4 py-3 backdrop-blur-xl">
      {back && (
        <Link href={back} className="rounded-full p-2 text-white transition hover:bg-white/10 active:scale-90">
          <ArrowLeft size={20} weight="bold" />
        </Link>
      )}
      <h1 className="flex-1 truncate text-xl font-black text-white">{title}</h1>
      {right}
      <a
        href="https://github.com/rumaiz-ahmed/ghostwall"
        target="_blank"
        rel="noopener noreferrer"
        title="Open source on GitHub"
        className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold text-white transition hover:border-accent hover:text-accent active:scale-95"
      >
        <GithubLogo size={18} weight="fill" />
        <span className="hidden sm:inline">Open source</span>
        <Star size={14} weight="fill" className="text-amber-300" />
      </a>
    </header>
  );
}
