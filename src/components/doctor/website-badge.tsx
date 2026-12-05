'use client'

import { useState } from 'react'
import { BADGE_IMAGE_PATH, BADGE_SIZE, badgeHtml, badgeLinkUrl, badgeTextHtml, isBadgeSlug, type BadgeVariant } from '@/lib/member-badge'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(area)
      return ok
    } catch {
      return false
    }
  }
}

const button = 'dp-ui inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl px-4 text-[14px] font-extrabold'

function CopyBlock({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    if (!(await copyText(code))) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="mt-3">
      <p className="dp-ui text-[13px] font-extrabold text-[#3d4a57]">{label}</p>
      <textarea
        readOnly
        value={code}
        rows={4}
        aria-label={label}
        onFocus={(event) => event.currentTarget.select()}
        className="mt-1 w-full resize-none rounded-xl border-2 border-[#EFE5F5] bg-[#FBF9FC] p-3 font-mono text-[12px] leading-snug text-[#15202B]"
      />
      <button type="button" onClick={copy} aria-live="polite" className={`${button} mt-2 w-full bg-[#7A4A94] text-white`}>
        {copied ? 'Copied' : 'Copy code'}
      </button>
    </div>
  )
}

/** "Find me on NeuroChiro" badge with copy-paste code for the doctor's own website. */
export function WebsiteBadge({ slug, name }: { slug: string | null; name: string }) {
  const [variant, setVariant] = useState<BadgeVariant>('light')

  if (!isBadgeSlug(slug)) {
    return (
      <section id="badge" className="mt-3 rounded-[24px] border-2 border-[#EFE5F5] bg-white p-4 lg:p-5">
        <h2 className="dp-ui text-[20px] font-extrabold tracking-[-0.02em] text-[#15202B]">Find me on NeuroChiro badge</h2>
        <p className="mt-1 text-[14px] leading-snug text-[#5b6773]">Your badge appears here as soon as your public profile is live.</p>
      </section>
    )
  }

  return (
    <section id="badge" className="mt-3 rounded-[24px] border-2 border-[#EFE5F5] bg-white p-4 lg:p-5">
      <h2 className="dp-ui text-[20px] font-extrabold tracking-[-0.02em] text-[#15202B]">Find me on NeuroChiro badge</h2>
      <p className="mt-1 text-[14px] leading-snug text-[#5b6773]">
        Put this on your own website, so patients can see your NeuroChiro profile and so search engines can see the link. Paste the code into the footer or contact page of your site, or into an HTML block on Wix, Squarespace, or WordPress.
      </p>

      <div className="mt-3 flex gap-2" role="group" aria-label="Badge style">
        {(['light', 'dark'] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setVariant(option)}
            aria-pressed={variant === option}
            className={`${button} flex-1 ${variant === option ? 'bg-[#7A4A94] text-white' : 'border-2 border-[#EFE5F5] bg-white text-[#5C3473]'}`}
          >
            {option === 'light' ? 'Light badge' : 'Dark badge'}
          </button>
        ))}
      </div>

      <div className={`mt-3 flex justify-center rounded-[18px] p-4 ${variant === 'light' ? 'bg-[#F7F4F9]' : 'bg-[#E5E7EB]'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BADGE_IMAGE_PATH[variant]} width={BADGE_SIZE.width} height={BADGE_SIZE.height} alt="Find me on NeuroChiro badge preview" />
      </div>

      <CopyBlock label="Badge code (image link)" code={badgeHtml(slug, variant, name)} />
      <CopyBlock label="Text link code (if your site only allows links)" code={badgeTextHtml(slug)} />

      <p className="mt-3 rounded-xl bg-[#FBF9FC] px-3 py-2 text-[13px] leading-snug text-[#5b6773]">
        <span className="dp-ui font-extrabold text-[#3d4a57]">Where it goes: </span>
        <a href={badgeLinkUrl(slug)} target="_blank" rel="noopener" className="break-all underline">your NeuroChiro profile</a>
      </p>
    </section>
  )
}
