"use client";

import { useEffect, useState } from "react";

// 0 until mounted (keeps prerender stable), then ticks.
export function useNow(ms = 20000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
