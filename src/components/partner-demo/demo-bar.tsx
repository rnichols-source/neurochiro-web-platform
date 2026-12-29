import Link from "next/link";
import { demoHref, neighbors, PAGE_INFO, talkTrack, type DemoPageKey, type DemoTier } from "@/lib/partner-demo/data";

export function ExampleBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full bg-[#FCEBDF] px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#8C3A12] ${className}`}>
      Example
    </span>
  );
}

// Bottom bar on every demo page: what this is, what to say, and where to click next.
export default function DemoBar({ tier, page }: { tier: DemoTier; page: DemoPageKey }) {
  const { prev, next } = neighbors(tier, page);
  return (
    <>
      <div data-demo-bar-spacer className="h-40 lg:h-28" aria-hidden />
      <div data-demo-bar className="fixed inset-x-0 bottom-0 z-[60] border-t-4 border-[#D66829] bg-[#1E2D3B] px-4 py-3 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.2)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 lg:flex-row lg:items-center lg:gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-[#F4A86F]">
              Example page · {tier.name} · {PAGE_INFO[page].who} · {tier.partner.name} is a made-up partner
            </p>
            <p className="mt-1 text-sm leading-snug text-white/90">{talkTrack(tier, page)}</p>
          </div>
          <nav className="flex shrink-0 flex-wrap items-center gap-2 text-sm font-bold" aria-label="Walkthrough">
            <Link href="/partners/demo" className="inline-flex min-h-11 items-center rounded-xl bg-white/10 px-3">The package</Link>
            {prev ? (
              <Link href={demoHref(tier.key, prev)} className="inline-flex min-h-11 items-center rounded-xl bg-white/10 px-3">
                Back: {PAGE_INFO[prev].label}
              </Link>
            ) : null}
            {next ? (
              <Link href={demoHref(tier.key, next)} className="inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-3">
                Next: {PAGE_INFO[next].label}
              </Link>
            ) : (
              <Link href="/partners/demo#packages" className="inline-flex min-h-11 items-center rounded-xl bg-[#D66829] px-3">Done: back to the package</Link>
            )}
          </nav>
        </div>
      </div>
    </>
  );
}

// Jumps from a member view to the same moment in the example partner portal.
export function PartnerSideLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} data-partner-side className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-dashed border-[#7A4A94] px-3 text-sm font-bold text-[#5C3473]">
      Partner side: {label}
    </Link>
  );
}
