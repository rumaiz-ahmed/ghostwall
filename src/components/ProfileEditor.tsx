"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { DiceFive, EyeSlash, Ghost as GhostIcon, ImageBroken, ShieldCheck } from "@phosphor-icons/react";
import { useGhostCtx } from "@/context/Ghost";
import { useToast } from "@/context/Toast";
import { Avatar } from "@/components/Avatar";
import { AVATARS } from "@/lib/avatar";
import { randomGhostName } from "@/lib/names";

const NAME_RE = /^[\p{L}\p{N} _.'-]{2,24}$/u;

// Used for first-time onboarding (mode "create") and later edits (mode "edit").
export function ProfileEditor({ mode, onClose }: { mode: "create" | "edit"; onClose?: () => void }) {
  const { ghost, saveProfile } = useGhostCtx();
  const toast = useToast();
  const [name, setName] = useState(ghost?.name ?? "");
  const [avatar, setAvatar] = useState(ghost?.avatar ?? "👻");
  const [bio, setBio] = useState(ghost?.bio ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [spin, setSpin] = useState(0);

  if (!ghost) return null;
  const clean = name.trim().replace(/\s+/g, " ");
  const valid = NAME_RE.test(clean);

  async function save(keepRandom = false) {
    if (!keepRandom && !valid) {
      setErr("Names are 2 to 24 characters: letters, numbers, spaces and . _ ' -");
      return;
    }
    setBusy(true);
    const e = await saveProfile({
      name: keepRandom ? undefined : clean,
      avatar: keepRandom ? undefined : avatar,
      bio: keepRandom ? undefined : bio.trim().slice(0, 160),
      onboarded: true,
    });
    setBusy(false);
    if (e) setErr(e);
    else {
      toast(mode === "create" ? "Welcome to the wall, ghost" : "Profile updated", "success");
      onClose?.();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:items-center"
      onClick={() => mode === "edit" && onClose?.()}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-md rounded-3xl border border-accent/30 bg-zinc-950 p-6 shadow-2xl"
      >
        <div className="mb-1 flex items-center gap-2 text-accent">
          <GhostIcon size={26} weight="fill" />
          <span className="text-sm font-bold tracking-widest uppercase">
            {mode === "create" ? "Welcome to Ghostwall" : "Edit profile"}
          </span>
        </div>
        <h2 className="text-3xl font-black text-white">
          {mode === "create" ? "Create your ghost" : "Update your ghost"}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Pick a name and an emoji. That&apos;s your whole identity here.
        </p>

        {/* live preview */}
        <motion.div layout className="my-5 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <motion.div key={avatar} initial={{ scale: 0.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 15 }}>
            <Avatar id={ghost.id} emoji={avatar} size={64} />
          </motion.div>
          <div className="min-w-0">
            <div className="truncate text-xl font-black text-white">{clean || "Your name"}</div>
            <div className="truncate text-sm text-zinc-400">{bio.trim() || "No bio yet"}</div>
          </div>
        </motion.div>

        <label className="text-xs font-bold tracking-widest text-zinc-500 uppercase">Ghost name</label>
        <div className="mt-1 flex gap-2">
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value.slice(0, 24));
              setErr(null);
            }}
            placeholder="Neon Pigeon"
            className={`min-w-0 flex-1 rounded-xl border bg-white/[0.04] px-4 py-2.5 text-white outline-none focus:border-accent ${
              name && !valid ? "border-rose-500/60" : "border-white/15"
            }`}
          />
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              setName(randomGhostName());
              setSpin((s) => s + 1);
              setErr(null);
            }}
            title="Random name"
            className="rounded-xl border border-white/15 px-3 text-accent hover:border-accent"
          >
            <motion.span animate={{ rotate: spin * 360 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="inline-flex">
              <DiceFive size={24} weight="duotone" />
            </motion.span>
          </motion.button>
        </div>

        <label className="mt-4 block text-xs font-bold tracking-widest text-zinc-500 uppercase">Pick an emoji</label>
        <div className="mt-2 grid grid-cols-8 gap-1.5">
          {AVATARS.map((a) => (
            <motion.button
              key={a}
              type="button"
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => setAvatar(a)}
              className={`rounded-xl py-1.5 text-2xl ${a === avatar ? "bg-accent/20 ring-1 ring-accent" : "hover:bg-white/10"}`}
            >
              {a}
            </motion.button>
          ))}
        </div>

        <label className="mt-4 flex justify-between text-xs font-bold tracking-widest text-zinc-500 uppercase">
          <span>Bio (optional)</span>
          <span>{bio.length}/160</span>
        </label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value.slice(0, 160))}
          rows={2}
          placeholder="Ships on Fridays. Regrets nothing."
          className="mt-1 w-full resize-none rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-white outline-none focus:border-accent"
        />

        <ul className="mt-4 space-y-1.5 text-xs text-zinc-500">
          <li className="flex items-center gap-2"><EyeSlash size={16} className="text-accent" /> No real name, email or sign-up. You&apos;re anonymous.</li>
          <li className="flex items-center gap-2"><ImageBroken size={16} className="text-accent" /> No photos or media. Emoji only.</li>
          <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-accent" /> Your identity lives in this browser. Clear it and you start fresh.</li>
        </ul>

        {err && <p className="mt-3 text-sm text-rose-400">{err}</p>}

        <div className="mt-5 flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.96 }}
            whileHover={{ scale: 1.02 }}
            disabled={busy}
            onClick={() => save()}
            className="flex-1 rounded-full bg-accent py-3 text-lg font-black text-black disabled:opacity-50"
          >
            {busy ? "Saving…" : mode === "create" ? "Enter the wall" : "Save"}
          </motion.button>
          {mode === "create" ? (
            <button onClick={() => save(true)} disabled={busy} className="text-sm text-zinc-500 hover:text-white">
              Keep random
            </button>
          ) : (
            <button onClick={onClose} className="text-sm text-zinc-500 hover:text-white">
              Cancel
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
