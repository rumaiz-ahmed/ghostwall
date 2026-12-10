export function Logo({ big = false }: { big?: boolean }) {
  return (
    <div className={`font-black tracking-tight text-white ${big ? "text-6xl" : "text-2xl"}`}>
      Ghostwall <span className="text-accent">👻</span>
    </div>
  );
}
