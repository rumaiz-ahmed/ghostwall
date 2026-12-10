"use client";

import { motion } from "motion/react";

const COLORS = ["#39ff88", "#f472b6", "#fbbf24", "#38bdf8", "#a78bfa"];

export function Confetti({ count = 36 }: { count?: number }) {
  // deterministic pseudo-random so SSR/CSR agree
  const bits = Array.from({ length: count }, (_, i) => {
    const a = (i * 137.5) % 360;
    const d = 120 + ((i * 53) % 160);
    return {
      x: Math.cos((a * Math.PI) / 180) * d,
      y: Math.sin((a * Math.PI) / 180) * d - 80,
      r: (i * 47) % 360,
      c: COLORS[i % COLORS.length],
      s: 6 + (i % 5) * 2,
    };
  });
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute rounded-sm"
          style={{ width: b.s, height: b.s * 0.5, background: b.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: b.x, y: b.y + 260, opacity: 0, rotate: b.r * 3 }}
          transition={{ duration: 1.6 + (i % 4) * 0.2, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
