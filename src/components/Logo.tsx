import { Ghost } from "@phosphor-icons/react/dist/ssr";

export function Logo({ big = false }: { big?: boolean }) {
  return (
    <div className={`flex items-center gap-2 font-black tracking-tight text-white ${big ? "text-6xl" : "text-2xl"}`}>
      Ghostwall <Ghost weight="fill" className="text-accent" size={big ? 56 : 26} />
    </div>
  );
}
