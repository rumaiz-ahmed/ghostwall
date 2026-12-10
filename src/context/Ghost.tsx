"use client";

import { createContext, useContext } from "react";
import { useGhost, type Ghost, type ProfilePatch } from "@/hooks/useGhost";

type Ctx = {
  ghost: Ghost | null;
  error: string | null;
  setAvatar: (a: string) => Promise<void>;
  saveProfile: (p: ProfilePatch) => Promise<string | null>;
};
const GhostCtx = createContext<Ctx>({
  ghost: null,
  error: null,
  setAvatar: async () => {},
  saveProfile: async () => null,
});

export function GhostProvider({ children }: { children: React.ReactNode }) {
  const value = useGhost();
  return <GhostCtx.Provider value={value}>{children}</GhostCtx.Provider>;
}

export const useGhostCtx = () => useContext(GhostCtx);
