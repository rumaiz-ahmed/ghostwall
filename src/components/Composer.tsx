"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import type { Ghost } from "@/hooks/useGhost";

const MAX = 280;

export function Composer({ ghost }: { ghost: Ghost }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    setErr(null);
    const { error } = await getSupabase()
      .from("posts")
      .insert({ user_id: ghost.id, display_name: ghost.name, body: text });
    setBusy(false);
    if (error) setErr(error.message);
    else setBody("");
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, MAX))}
        maxLength={MAX}
        rows={3}
        placeholder="Whisper something to the wall…"
        className="w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-base text-white placeholder-zinc-600 outline-none focus:border-accent"
      />
      <div className="flex items-center justify-between">
        <span className={`text-sm ${body.length > 260 ? "text-accent" : "text-zinc-500"}`}>
          {body.length}/{MAX}
        </span>
        <button
          type="submit"
          disabled={busy || !body.trim()}
          className="rounded-full bg-accent px-6 py-2 font-bold text-black transition active:scale-95 disabled:opacity-40"
        >
          {busy ? "…" : "Post"}
        </button>
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}
    </form>
  );
}
