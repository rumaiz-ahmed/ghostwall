import { colorFor } from "@/lib/avatar";

export function Avatar({ id, emoji, size = 40 }: { id: string; emoji?: string | null; size?: number }) {
  const c = colorFor(id);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.55,
        background: `${c}22`,
        border: `1.5px solid ${c}88`,
      }}
    >
      {emoji || "👻"}
    </span>
  );
}
