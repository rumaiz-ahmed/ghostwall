"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { Avatar } from "@/components/Avatar";
import type { Ghost } from "@/hooks/useGhost";

const MAX = 280;

export function Composer({
  ghost,
  parentId,
  placeholder = "What's happening on the wall?",
  cta = "Post",
}: {
  ghost: Ghost;
  parentId?: string;
  placeholder?: string;
  cta?: string;
}) {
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
      .insert({ user_id: ghost.id, display_name: ghost.name, body: text, parent_id: parentId ?? null });
    setBusy(false);
    if (error) setErr(error.message);
    else setBody("");
  }

  return (
    <form onSubmit={submit} className="flex gap-3 border-b border-white/10 px-4 py-3">
      <Avatar id={ghost.id} emoji={ghost.avatar} />
      <div className="flex-1">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value.slice(0, MAX))}
          maxLength={MAX}
          rows={2}
          placeholder={placeholder}
          className="w-full resize-none bg-transparent pt-2 text-lg text-white placeholder-zinc-600 outline-none"
        />
        <div className="flex items-center justify-between">
          <span className={`text-sm ${body.length > 260 ? "text-accent" : "text-zinc-500"}`}>
            {body.length}/{MAX}
          </span>
          <button
            type="submit"
            disabled={busy || !body.trim()}
            className="rounded-full bg-accent px-5 py-1.5 font-bold text-black transition active:scale-95 disabled:opacity-40"
          >
            {busy ? "…" : cta}
          </button>
        </div>
        {err && <p className="text-sm text-red-400">{err}</p>}
      </div>
    </form>
  );
}
