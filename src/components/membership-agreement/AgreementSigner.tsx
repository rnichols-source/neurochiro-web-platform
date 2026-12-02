'use client'

import { useEffect, useRef, useState } from 'react'
import {
  AGREEMENT_INTRO,
  AGREEMENT_SECTIONS,
  AGREEMENT_TITLE,
  AGREEMENT_VERSION,
  planSummary,
  type AgreementPlan,
} from '@/lib/membership-agreement/text'
import type { AgreementFields } from '@/lib/membership-agreement/sign-input'

export type SignerState = AgreementFields & {
  signedName: string
  agreed: boolean
  esignConsent: boolean
  initialRenewal: boolean
  initialLikeness: boolean
  initialLiability: boolean
  signatureImage: string
}

const fieldClass = 'mt-1 w-full min-h-11 rounded-xl border border-black/10 bg-white px-3 py-2 text-base font-normal text-neuro-navy'

export function AgreementText({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-xl border border-black/10 bg-white p-4 text-sm leading-relaxed text-neuro-navy ${className}`}>
      <p className="text-base font-bold">{AGREEMENT_TITLE}</p>
      <p className="text-xs text-neuro-navy/60">Version {AGREEMENT_VERSION}</p>
      <p className="mt-3">{AGREEMENT_INTRO}</p>
      {AGREEMENT_SECTIONS.map((section) => (
        <div key={section.heading} className="mt-4">
          <p className="font-bold">{section.heading}</p>
          {(section.paragraphs || []).map((p) => <p key={p} className="mt-1">{p}</p>)}
          {section.bullets?.length ? (
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {section.bullets.map((b) => <li key={b}>{b}</li>)}
            </ul>
          ) : null}
          {(section.after || []).map((p) => <p key={p} className="mt-1">{p}</p>)}
        </div>
      ))}
    </div>
  )
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' })
}

function SignaturePad({ onChange }: { onChange: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const dirty = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = window.devicePixelRatio || 1
    canvas.width = canvas.offsetWidth * ratio
    canvas.height = canvas.offsetHeight * ratio
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(ratio, ratio)
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#1E2D3B'
  }, [])

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        aria-label="Draw your signature"
        className="h-32 w-full touch-none rounded-xl border border-dashed border-black/20 bg-white"
        onPointerDown={(event) => {
          const ctx = canvasRef.current?.getContext('2d')
          if (!ctx) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drawing.current = true
          const { x, y } = point(event)
          ctx.beginPath()
          ctx.moveTo(x, y)
        }}
        onPointerMove={(event) => {
          if (!drawing.current) return
          const ctx = canvasRef.current?.getContext('2d')
          if (!ctx) return
          const { x, y } = point(event)
          ctx.lineTo(x, y)
          ctx.stroke()
          dirty.current = true
        }}
        onPointerUp={() => {
          drawing.current = false
          if (dirty.current && canvasRef.current) onChange(canvasRef.current.toDataURL('image/png'))
        }}
      />
      <button
        type="button"
        className="mt-2 min-h-11 rounded-xl border border-black/10 bg-white px-4 text-sm font-bold text-neuro-navy"
        onClick={() => {
          const canvas = canvasRef.current
          const ctx = canvas?.getContext('2d')
          if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
          dirty.current = false
          onChange('')
        }}
      >
        Clear drawing
      </button>
    </div>
  )
}

/**
 * Fill in and sign. Controlled: the parent keeps the state and submits it with the plan.
 * Used on the personal signing page, /agreement/sign/<token>.
 */
export function AgreementSigner({
  value,
  onChange,
  plan,
  priceLabel,
  showContactFields = true,
}: {
  value: SignerState
  onChange: (next: SignerState) => void
  plan: AgreementPlan
  priceLabel: string
  showContactFields?: boolean
}) {
  const [drawOpen, setDrawOpen] = useState(Boolean(value.signatureImage))
  const set = <K extends keyof SignerState>(key: K, next: SignerState[K]) => onChange({ ...value, [key]: next })

  return (
    <section aria-labelledby="agreement-heading" className="space-y-4">
      <div>
        <h2 id="agreement-heading" className="text-xl font-bold text-neuro-navy">Membership agreement</h2>
        <p className="mt-1 text-base text-neuro-navy/80">Read it, fill in your details, and sign. A signed copy is emailed to you.</p>
      </div>
      <div className="max-h-96 overflow-y-auto rounded-xl print:max-h-none print:overflow-visible" tabIndex={0} aria-label="Membership agreement text">
        <AgreementText />
      </div>
      <p className="rounded-xl bg-white px-3 py-3 text-base font-bold text-neuro-navy">
        Your plan: {planSummary(plan, priceLabel)}
      </p>

      {showContactFields ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-base font-bold">
            Full name
            <input required autoComplete="name" value={value.fullName} onChange={(e) => set('fullName', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            Credentials <span className="font-normal text-neuro-navy/70">Optional, e.g. DC</span>
            <input value={value.credentials} onChange={(e) => set('credentials', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold sm:col-span-2">
            Practice name
            <input required autoComplete="organization" value={value.practiceName} onChange={(e) => set('practiceName', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            Email
            <input required type="email" autoComplete="email" value={value.email} onChange={(e) => set('email', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            Phone
            <input required type="tel" autoComplete="tel" value={value.phone} onChange={(e) => set('phone', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold sm:col-span-2">
            Practice address
            <input required autoComplete="street-address" value={value.address} onChange={(e) => set('address', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            City
            <input required autoComplete="address-level2" value={value.city} onChange={(e) => set('city', e.target.value)} className={fieldClass} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-base font-bold">
              State
              <input autoComplete="address-level1" value={value.state} onChange={(e) => set('state', e.target.value)} className={fieldClass} />
            </label>
            <label className="block text-base font-bold">
              ZIP
              <input autoComplete="postal-code" value={value.postalCode} onChange={(e) => set('postalCode', e.target.value)} className={fieldClass} />
            </label>
          </div>
          <label className="block text-base font-bold">
            License number <span className="font-normal text-neuro-navy/70">Optional</span>
            <input value={value.licenseNumber} onChange={(e) => set('licenseNumber', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            License state(s) <span className="font-normal text-neuro-navy/70">Optional</span>
            <input value={value.licenseStates} onChange={(e) => set('licenseStates', e.target.value)} className={fieldClass} />
          </label>
          <label className="block text-base font-bold">
            Website <span className="font-normal text-neuro-navy/70">Optional</span>
            <input type="url" inputMode="url" autoComplete="url" value={value.website} onChange={(e) => set('website', e.target.value)} className={fieldClass} placeholder="https://" />
          </label>
          <label className="block text-base font-bold">
            Instagram <span className="font-normal text-neuro-navy/70">Optional</span>
            <input value={value.instagram} onChange={(e) => set('instagram', e.target.value)} className={fieldClass} placeholder="@yourclinic" autoComplete="off" />
          </label>
        </div>
      ) : null}

      <div className="rounded-xl border border-black/10 bg-white p-4 space-y-3">
        <label className="block text-base font-bold">
          Type your full name to sign
          <input
            required
            autoComplete="off"
            value={value.signedName}
            onChange={(e) => set('signedName', e.target.value)}
            className={`${fieldClass} font-serif text-xl italic`}
            placeholder={value.fullName || 'Full name'}
          />
        </label>
        <p className="text-sm text-neuro-navy/70">Date: {todayLabel()}</p>
        {drawOpen ? (
          <SignaturePad onChange={(dataUrl) => set('signatureImage', dataUrl)} />
        ) : (
          <button type="button" onClick={() => setDrawOpen(true)} className="min-h-11 text-sm font-bold text-neuro-orange underline">
            Also draw your signature (optional)
          </button>
        )}
        <fieldset className="space-y-3">
          <legend className="text-base font-bold">Please initial by checking each box</legend>
          <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
            <input type="checkbox" required className="mt-1 h-5 w-5 shrink-0" checked={value.initialRenewal} onChange={(e) => set('initialRenewal', e.target.checked)} />
            <span>I understand my membership renews automatically until I cancel, and that the monthly plan has a 6-month minimum commitment (Sections 2 and 8).</span>
          </label>
          <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
            <input type="checkbox" required className="mt-1 h-5 w-5 shrink-0" checked={value.initialLikeness} onChange={(e) => set('initialLikeness', e.target.checked)} />
            <span>I grant the name and likeness license in Section 7, and I understand unposted clips are cancelled if I cancel (Section 5).</span>
          </label>
          <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
            <input type="checkbox" required className="mt-1 h-5 w-5 shrink-0" checked={value.initialLiability} onChange={(e) => set('initialLiability', e.target.checked)} />
            <span>I have read the Limitation of Liability and Indemnification terms (Sections 11 and 12).</span>
          </label>
        </fieldset>
        <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
          <input
            type="checkbox"
            required
            className="mt-1 h-5 w-5 shrink-0"
            checked={value.agreed}
            onChange={(e) => set('agreed', e.target.checked)}
          />
          <span>
            <span className="font-bold">I agree. </span>
            I have read and agree to every term of the NeuroChiro Pro Membership Agreement.
            {plan === 'monthly' ? ' I understand the monthly plan has a 6-month minimum commitment.' : ''}
          </span>
        </label>
        <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
          <input
            type="checkbox"
            required
            className="mt-1 h-5 w-5 shrink-0"
            checked={value.esignConsent}
            onChange={(e) => set('esignConsent', e.target.checked)}
          />
          <span>
            <span className="font-bold">I consent to sign electronically. </span>
            I understand my electronic signature has the same legal effect as a handwritten signature. I agree to receive this agreement, my signed copy, and notices by email.
          </span>
        </label>
      </div>
    </section>
  )
}
