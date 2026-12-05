import Link from 'next/link'

/** Plain, phone-first wrapper for the pages behind NeuroChiro TV QR codes. */
export function TvPageShell({
  eyebrow,
  title,
  lead,
  children,
  disclaimer = true,
  cta = true,
}: {
  eyebrow: string
  title: string
  lead?: string
  children: React.ReactNode
  disclaimer?: boolean
  cta?: boolean
}) {
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 pb-20 pt-28 text-neuro-navy">
      <p className="text-sm font-extrabold uppercase tracking-wide text-neuro-orange-ink">{eyebrow}</p>
      <h1 className="mt-1 text-4xl font-black leading-tight">{title}</h1>
      {lead ? <p className="mt-3 text-lg leading-relaxed text-neuro-gray">{lead}</p> : null}
      <div className="mt-6 space-y-6">{children}</div>
      {cta ? (
        <section className="mt-10 rounded-2xl bg-neuro-navy p-5 text-white">
          <p className="text-lg font-black">Need a nervous system chiropractor?</p>
          <p className="mt-1 text-white/80">Find a NeuroChiro doctor near you, or for someone you love in another city.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/tv/find" className="inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-extrabold text-neuro-navy">
              Find a doctor
            </Link>
            <Link href="/tv/share" className="inline-flex min-h-12 items-center rounded-xl border-2 border-white px-5 font-extrabold text-white">
              Share your chiropractor
            </Link>
          </div>
        </section>
      ) : null}
      {disclaimer ? (
        <p className="mt-6 text-sm leading-relaxed text-neuro-gray">
          This page is general information and is not medical advice. It does not replace a visit with your own doctor.
        </p>
      ) : null}
    </main>
  )
}

export function SourceList({ items }: { items: { label: string; href: string }[] }) {
  return (
    <div>
      <h2 className="text-lg font-black">Sources</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-neuro-gray">
        {items.map((item) => (
          <li key={item.href}>
            <a href={item.href} target="_blank" rel="noopener noreferrer" className="font-bold text-neuro-orange-ink underline">
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border-2 border-neuro-navy/10 bg-white p-5">
      {title ? <h2 className="text-xl font-black">{title}</h2> : null}
      <div className={title ? 'mt-2' : ''}>{children}</div>
    </section>
  )
}
