"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "motion/react";

export function AnimatedNumber({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value]);
  return (
    <>
      {shown}
      {suffix}
    </>
  );
}
