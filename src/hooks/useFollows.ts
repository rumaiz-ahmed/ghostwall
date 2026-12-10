"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

// ids the current ghost follows (null while loading)
export function useFollows(myId?: string) {
  const [ids, setIds] = useState<string[] | null>(null);

  useEffect(() => {
    if (!myId) return;
    getSupabase()
      .from("follows")
      .select("followee_id")
      .eq("follower_id", myId)
      .then(({ data }) => setIds((data ?? []).map((r: { followee_id: string }) => r.followee_id)));
  }, [myId]);

  const toggle = useCallback(
    async (target: string) => {
      if (!myId) return false;
      const supabase = getSupabase();
      const following = ids?.includes(target) ?? false;
      setIds((cur) => (following ? (cur ?? []).filter((x) => x !== target) : [...(cur ?? []), target]));
      if (following) await supabase.from("follows").delete().eq("follower_id", myId).eq("followee_id", target);
      else await supabase.from("follows").insert({ follower_id: myId, followee_id: target });
      return !following;
    },
    [ids, myId],
  );

  return { ids, toggle };
}
