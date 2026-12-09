'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { TvTier } from '@/lib/tv/plans'
import { submitTvIntake } from './actions'
import { WIFI_SECURITY_OPTIONS } from '@/lib/tv/wifi-fields'

type Defaults = Record<
  'practiceName' | 'contactName' | 'contactPhone' | 'website' | 'brandColors' | 'services' | 'offer' | 'shippingName' | 'line1' | 'line2' | 'city' | 'state' | 'postal_code' | 'notes' | 'bookingUrl' | 'googleReviewUrl' | 'instagram' | 'facebook' | 'otherSocial' | 'hours' | 'teamNotes' | 'wifiSsid' | 'wifiSecurity' | 'wifiNote',
  string
> & { screens: number }

const input = 'mt-1 block min-h-11 w-full rounded-xl border border-neuro-navy/20 bg-white px-3 text-base text-neuro-navy focus:border-neuro-orange focus:outline-none'
const label = 'block text-sm font-bold text-neuro-navy'

function Field({ name, title, defaultValue, required, type = 'text', autoComplete, hint }: { name: string; title: string; defaultValue: string; required?: boolean; type?: string; autoComplete?: string; hint?: string }) {
  return (
    <label className={label}>
      {title}{required ? <span className="text-neuro-orange-ink"> *</span> : null}
      <input name={name} type={type} defaultValue={defaultValue} required={required} autoComplete={autoComplete} className={input} />
      {hint ? <span className="mt-1 block text-xs font-normal text-gray-600">{hint}</span> : null}
    </label>
  )
}

export function IntakeForm({ token, tier, hasLogo, isMember, photoCount, defaults, wifiHidden, hasSavedWifiPassword }: { token: string; tier: TvTier; hasLogo: boolean; isMember: boolean; photoCount: number; defaults: Defaults; wifiHidden: boolean; hasSavedWifiPassword: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [showWifiPassword, setShowWifiPassword] = useState(false)
  const [wifiSecurity, setWifiSecurity] = useState(defaults.wifiSecurity)
  const [isPending, startTransition] = useTransition()

  if (done) {
    return (
      <div role="status" className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        <h2 className="text-2xl font-black text-neuro-navy">Got it. Thank you!</h2>
        <p className="mt-2 text-gray-700">We will set up your player box and email you when it ships. Your loop plays as soon as you plug it in.</p>
        {notice ? <p role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">{notice}</p> : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => setDone(false)} className="min-h-11 rounded-xl border border-neuro-navy/20 px-4 font-bold text-neuro-navy">Edit my details</button>
          <Link href="/tv" className="inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-4 font-bold text-white">Back to NeuroChiro TV</Link>
        </div>
      </div>
    )
  }

  return (
    <form
      className="mt-8 space-y-8"
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        setNotice(null)
        const form = new FormData(event.currentTarget)
        startTransition(async () => {
          const result = await submitTvIntake(token, form)
          if (result.ok) {
            setNotice(result.notice || null)
            setDone(true)
          }
          else setError(result.error)
        })
      }}
    >
      <fieldset className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        <legend className="px-1 text-lg font-black text-neuro-navy">Your practice</legend>
        <Field name="practiceName" title="Practice name (as it should appear on screen)" defaultValue={defaults.practiceName} required autoComplete="organization" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="contactName" title="Contact name" defaultValue={defaults.contactName} required autoComplete="name" />
          <Field name="contactPhone" title="Contact phone" type="tel" defaultValue={defaults.contactPhone} required autoComplete="tel" />
        </div>
        <Field name="website" title="Website" defaultValue={defaults.website} autoComplete="url" required={!isMember} hint={isMember ? undefined : 'Your QR codes send patients to your website or your booking link.'} />
        <Field name="bookingUrl" title="Online booking link" defaultValue={defaults.bookingUrl} hint="Optional. If you add one, it becomes the link behind your QR codes." />
        <label className={label}>
          Number of TVs in your office
          <input name="screens" type="number" min={1} max={10} defaultValue={defaults.screens} className={input} />
          <span className="mt-1 block text-xs font-normal text-gray-600">If this is more than your plan, we will reach out before adding a screen.</span>
        </label>
      </fieldset>

      {tier === 'custom' ? (
        <fieldset className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
          <legend className="px-1 text-lg font-black text-neuro-navy">Your custom slides</legend>
          <label className={label}>
            Logo {hasLogo ? '(uploaded, add a new file to replace it)' : null}
            <input name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="mt-1 block w-full text-sm text-neuro-navy file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-neuro-navy file:px-4 file:font-bold file:text-white" />
            <span className="mt-1 block text-xs font-normal text-gray-600">PNG, JPG, WebP or SVG, up to 3 MB.</span>
          </label>
          {!hasLogo ? (
            <label className="flex min-h-11 items-center gap-2 text-sm text-neuro-navy">
              <input type="checkbox" name="logoLater" className="h-5 w-5" /> I will email my logo later
            </label>
          ) : null}
          <label className={label}>
            Office photos (up to 6){photoCount > 0 ? ` (${photoCount} uploaded, add more to keep them all)` : ''}
            <input name="photos" type="file" multiple accept="image/png,image/jpeg,image/webp" className="mt-1 block w-full text-sm text-neuro-navy file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-neuro-navy file:px-4 file:font-bold file:text-white" />
            <span className="mt-1 block text-xs font-normal text-gray-600">Your front desk, your team, your space. PNG, JPG or WebP, up to 5 MB each.</span>
          </label>
          <Field name="brandColors" title="Brand colors" defaultValue={defaults.brandColors} hint="Hex codes if you have them, like #1E2D3B and #D66829, or just describe them." />
          <Field name="googleReviewUrl" title="Google review link" defaultValue={defaults.googleReviewUrl} hint="The link patients use to leave you a Google review. It becomes a QR code on your review slide." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="instagram" title="Instagram" defaultValue={defaults.instagram} hint="@handle or a link" />
            <Field name="facebook" title="Facebook page" defaultValue={defaults.facebook} hint="A link to your page" />
          </div>
          <Field name="otherSocial" title="Other social links" defaultValue={defaults.otherSocial} hint="YouTube, TikTok and so on" />
          <label className={label}>
            Office hours
            <textarea name="hours" rows={3} defaultValue={defaults.hours} className={`${input} py-2`} placeholder="Mon to Wed 8:30am to 6pm, Thu 7am to 3pm, Fri to Sun closed" />
          </label>
          <label className={label}>
            Team (names, roles, a line about each)
            <textarea name="teamNotes" rows={3} defaultValue={defaults.teamNotes} className={`${input} py-2`} />
          </label>
          <label className={label}>
            Services you want patients to know about
            <textarea name="services" rows={3} defaultValue={defaults.services} className={`${input} py-2`} />
          </label>
          <label className={label}>
            Current office offer or spotlight
            <textarea name="offer" rows={3} defaultValue={defaults.offer} className={`${input} py-2`} />
            <span className="mt-1 block text-xs font-normal text-gray-600">This fills your spotlight slide. Changes are due by the 20th of each month.</span>
          </label>
        </fieldset>
      ) : null}

      <fieldset className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        <legend className="px-1 text-lg font-black text-neuro-navy">Ship the player box to</legend>
        <p className="text-sm text-gray-600">We filled this in from checkout. Please confirm or fix it.</p>
        <Field name="shippingName" title="Name or practice" defaultValue={defaults.shippingName} required autoComplete="shipping name" />
        <Field name="line1" title="Street address" defaultValue={defaults.line1} required autoComplete="shipping address-line1" />
        <Field name="line2" title="Suite or unit" defaultValue={defaults.line2} autoComplete="shipping address-line2" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field name="city" title="City" defaultValue={defaults.city} required autoComplete="shipping address-level2" />
          <Field name="state" title="State" defaultValue={defaults.state} required autoComplete="shipping address-level1" />
          <Field name="postal_code" title="ZIP" defaultValue={defaults.postal_code} required autoComplete="shipping postal-code" />
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        <legend className="px-1 text-lg font-black text-neuro-navy">Office WiFi</legend>
        <p className="text-sm text-gray-600">
          We set up your player with your WiFi before it ships, so your TV works as soon as you plug it in. Please use your main office WiFi. A guest network that asks patients to sign in on a web page will not work for the player.
        </p>
        <p className="rounded-xl bg-neuro-cream p-3 text-sm text-neuro-navy">
          Your WiFi password is encrypted when you save it. It is only used to set up your player, it is never sent in an email, and we delete it once your screen is set up.
        </p>
        <Field name="wifiSsid" title="WiFi network name" defaultValue={defaults.wifiSsid} hint="Type it exactly as it shows on your phone, including capital letters." autoComplete="off" />
        <label className={label}>
          WiFi password
          <span className="mt-1 flex gap-2">
            <input
              name="wifiPassword"
              type={showWifiPassword ? 'text' : 'password'}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
              placeholder={hasSavedWifiPassword ? 'Saved. Leave blank to keep it.' : ''}
              className={`${input} mt-0`}
            />
            <button type="button" onClick={() => setShowWifiPassword((on) => !on)} aria-pressed={showWifiPassword} className="min-h-11 rounded-xl border border-neuro-navy/20 px-4 text-sm font-bold text-neuro-navy">
              {showWifiPassword ? 'Hide' : 'Show'}
            </button>
          </span>
          <span className="mt-1 block text-xs font-normal text-gray-600">It is case sensitive. Double check the spelling, because one wrong letter keeps your TV offline.</span>
        </label>
        <label className={label}>
          Security type
          <select name="wifiSecurity" value={wifiSecurity} onChange={(event) => setWifiSecurity(event.target.value)} className={input}>
            {WIFI_SECURITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-gray-600">If you are not sure, leave it on WPA2.</span>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm text-neuro-navy">
          <input type="checkbox" name="wifiHidden" defaultChecked={wifiHidden} className="h-5 w-5" /> Hidden network (the name does not show in your phone&apos;s WiFi list)
        </label>
        <label className={label}>
          WiFi note (optional)
          <textarea name="wifiNote" rows={2} maxLength={300} defaultValue={defaults.wifiNote} className={`${input} py-2`} placeholder="Example: use the staff network, not the guest one. Or: we will use an ethernet cable." />
        </label>
      </fieldset>

      <fieldset className="rounded-3xl bg-white p-6 ring-1 ring-neuro-navy/10">
        <legend className="px-1 text-lg font-black text-neuro-navy">Anything else?</legend>
        <label className={label}>
          Notes
          <textarea name="notes" rows={3} defaultValue={defaults.notes} className={`${input} py-2`} placeholder="Best time for delivery, TV location, questions" />
        </label>
      </fieldset>

      {error ? <p role="alert" className="text-sm font-bold text-red-700">{error}</p> : null}
      <button type="submit" disabled={isPending} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-neuro-orange px-6 text-base font-bold text-white hover:bg-neuro-orange-ink disabled:opacity-60">
        {isPending ? 'Saving...' : 'Save and finish setup'}
      </button>
    </form>
  )
}
