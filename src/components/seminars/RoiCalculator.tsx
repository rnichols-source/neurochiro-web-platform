"use client";

import { useMemo, useState } from "react";
import { breakEvenRegistrations, hostReturn } from "@/lib/seminars/promotion";

type TierOption = { id: string; name: string; priceUsd: number };

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

/**
 * Host ROI calculator. No conversion rates are assumed: the host types their
 * own ticket price and how many extra registrations they expect.
 */
export function RoiCalculator({ tiers, defaultTier, defaultTicket = 399, defaultExtra = 5 }: { tiers: TierOption[]; defaultTier: string; defaultTicket?: number; defaultExtra?: number }) {
  const [tierId, setTierId] = useState(defaultTier);
  const [ticket, setTicket] = useState(defaultTicket);
  const [extra, setExtra] = useState(defaultExtra);
  const tier = tiers.find((item) => item.id === tierId) || tiers[0];
  const breakEven = breakEvenRegistrations(tier.priceUsd, ticket);
  const result = useMemo(() => hostReturn(tier.priceUsd, ticket, extra), [tier.priceUsd, ticket, extra]);
  return (
    <div data-roi-calculator className="grid gap-6 rounded-3xl bg-white p-6 ring-1 ring-black/5 md:grid-cols-2">
      <div className="space-y-4">
        <label className="block text-sm font-bold text-neuro-navy">
          Tier
          <select value={tierId} onChange={(event) => setTierId(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-black/10 bg-white px-3 text-base">
            {tiers.map((item) => <option key={item.id} value={item.id}>{item.name} ({usd(item.priceUsd)})</option>)}
          </select>
        </label>
        <label className="block text-sm font-bold text-neuro-navy">
          Your ticket price
          <input type="number" min={0} step={1} inputMode="numeric" value={ticket} onChange={(event) => setTicket(Math.max(0, Number(event.target.value) || 0))} className="mt-1 min-h-11 w-full rounded-xl border border-black/10 px-3 text-base" />
        </label>
        <label className="block text-sm font-bold text-neuro-navy">
          Extra registrations you expect from NeuroChiro: <span className="text-neuro-orange-ink">{extra}</span>
          <input type="range" min={0} max={50} value={extra} onChange={(event) => setExtra(Number(event.target.value))} className="mt-2 w-full accent-[#B4501A]" />
        </label>
        <p className="text-xs text-gray-500">Your numbers, not ours. We do not promise a registration count. Your post-event report shows what actually happened.</p>
      </div>
      <div className="flex flex-col justify-center gap-3 rounded-2xl bg-neuro-navy p-6 text-white">
        <p className="text-sm font-bold text-white/70">Break even at</p>
        <p className="text-4xl font-black text-white">{breakEven == null ? "Enter a ticket price" : `${breakEven} ${breakEven === 1 ? "registration" : "registrations"}`}</p>
        <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-white/10 p-3"><p className="text-white/60">Ticket revenue</p><p className="text-lg font-black text-white">{usd(result.revenue)}</p></div>
          <div className="rounded-xl bg-white/10 p-3"><p className="text-white/60">After the tier</p><p className={`text-lg font-black ${result.net >= 0 ? "text-emerald-300" : "text-white"}`}>{usd(result.net)}</p></div>
        </div>
        {result.multiple != null ? <p className="text-sm text-white/70">{result.multiple}x what the {tier.name} tier costs</p> : null}
      </div>
    </div>
  );
}
