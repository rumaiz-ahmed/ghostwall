import { colorFor } from "@/lib/avatar";

export function Avatar({
  id,
  emoji,
  size = 40,
  online,
}: {
  id: string;
  emoji?: string | null;
  size?: number;
  online?: boolean;
}) {
  const c = colorFor(id);
  return (
    <span className="relative inline-flex shrink-0">
      <span
        className="inline-flex items-center justify-center rounded-full"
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
      {online && (
        <span
          className="absolute right-0 bottom-0 rounded-full border-2 border-black bg-accent"
          style={{ width: Math.max(10, size * 0.28), height: Math.max(10, size * 0.28) }}
        />
      )}
    </span>
  );
}
