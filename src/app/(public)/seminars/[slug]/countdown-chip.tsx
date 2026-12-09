"use client";

import { useEffect, useState } from "react";

function parts(target: number, now: number) {
  const ms = Math.max(0, target - now);
  return {
    days: Math.floor(ms / 86400000),
    hours: Math.floor((ms % 86400000) / 3600000),
    minutes: Math.floor((ms % 3600000) / 60000),
  };
}

/** Live countdown to a real date (event start or a real early-bird deadline). */
export function CountdownChip({ target, label }: { target: string; label: string }) {
  const at = new Date(target).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  if (!Number.isFinite(at)) return null;
  const left = parts(at, now ?? at);
  if (now != null && at <= now) return null;
  return (
    <div className="inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2 text-white ring-1 ring-white/15" aria-live="polite">
      <span className="text-[11px] font-black uppercase tracking-widest text-white/70">{label}</span>
      <span className="font-black tabular-nums">{now == null ? "" : `${left.days}d ${left.hours}h ${left.minutes}m`}</span>
    </div>
  );
}
