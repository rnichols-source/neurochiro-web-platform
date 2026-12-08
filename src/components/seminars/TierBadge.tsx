import { Star } from "lucide-react";

export function TierBadge({ label, tier, tone = "dark" }: { label: string; tier?: string; tone?: "dark" | "light" }) {
  return (
    <span
      data-tier-badge={tier || label}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-widest ${tone === "dark" ? "bg-neuro-orange-ink text-white" : "bg-neuro-orange-ink/10 text-neuro-orange-ink"}`}
    >
      <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
      {label}
    </span>
  );
}
