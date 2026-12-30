import Link from 'next/link'
import { PREVIEW_BANNER } from '@/lib/partners/preview-data'

const LINKS = [
  { href: '/partners/preview/doctor/partners', label: 'Doctor Partners page' },
  { href: '/partners/preview/doctor/partners/summit-supplements', label: 'Partner detail with deal and interest button' },
  { href: '/partners/preview/doctor/events', label: 'Doctor Events and replays' },
  { href: '/partners/preview/partner', label: 'Partner portal home' },
  { href: '/partners/preview/email', label: 'Monthly email preview' },
]

export default function PartnerPreviewHub() {
  return (
    <div className="space-y-4">
      <h1 className="font-heading text-3xl font-black">Partner flow preview</h1>
      <p className="text-sm text-gray-600">{PREVIEW_BANNER}</p>
      <p className="text-sm text-gray-600">These screens show a sample Growth Partner flow. There are no live partners yet.</p>
      <ul className="space-y-2">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="inline-flex min-h-11 items-center font-bold text-[#D66829]">{link.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
