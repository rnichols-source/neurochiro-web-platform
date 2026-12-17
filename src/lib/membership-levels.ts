/**
 * Public doctor membership levels. Change prices here and nowhere else.
 * Annual amounts are two months free (10 x monthly). They are easy to edit
 * and are not a separate billing system.
 *
 * Member checkout stays on the existing join flow. Growth and Done For You
 * charge only when a Stripe price id is set. Missing ids send people to the
 * membership call instead of creating a price.
 *
 * membership_tier (free / pro / ...) still controls access. membership_plan
 * is this ladder and does not change anyone's Stripe price.
 */

import { localTierLabel, localTierSlash, type DoctorCurrency } from './applications/prices.ts'
import { activeUsdDoctorPlan } from './pricing.ts'

export const DOCTOR_PLAN_IDS = ['member', 'growth', 'done_for_you'] as const
export type DoctorPlanId = (typeof DOCTOR_PLAN_IDS)[number]
export type UpgradePlanId = 'growth' | 'done_for_you'
export type BillingCycle = 'monthly' | 'annual'

export const DOCTOR_MEMBERSHIP_PRICES: Record<DoctorPlanId, { monthly: number; annual: number }> = {
  member: { monthly: 99, annual: 990 },
  growth: { monthly: 249, annual: 2490 },
  done_for_you: { monthly: 499, annual: 4990 },
}

/** Each extra office. Listing fee, then the add-on if that office gets posts or full social. */
export const EXTRA_OFFICE_MONTHLY = {
  listing: 99,
  growthPosts: 99,
  doneForYouSocial: 249,
} as const

export const MEMBER_PRICE_ENV: Record<BillingCycle, string> = {
  monthly: 'STRIPE_DOCTOR_MEMBER_MONTHLY_PRICE_ID',
  annual: 'STRIPE_DOCTOR_MEMBER_ANNUAL_PRICE_ID',
}

export const UPGRADE_PRICE_ENV: Record<UpgradePlanId, Record<BillingCycle, string>> = {
  growth: {
    monthly: 'STRIPE_DOCTOR_GROWTH_MONTHLY_PRICE_ID',
    annual: 'STRIPE_DOCTOR_GROWTH_ANNUAL_PRICE_ID',
  },
  done_for_you: {
    monthly: 'STRIPE_DOCTOR_DONE_FOR_YOU_MONTHLY_PRICE_ID',
    annual: 'STRIPE_DOCTOR_DONE_FOR_YOU_ANNUAL_PRICE_ID',
  },
}

const DEFAULT_MEMBERSHIP_CALL = 'https://calendly.com/drray-neurochirodirectory/neurochiro-membership-call'

const NON_PLAN_TYPES = new Set([
  'synapse_seat',
  'synapse_addon',
  'seminar_package',
  'seminar_addon',
  'seminar_featured',
  'neurochiro_tv',
  'job_feature',
  'job_post_nonmember',
  'job_listing',
  'doctor_application_setup',
  'neuros_signup',
  'conference_signup',
  'vendor',
  'seminar_listing',
  'course_purchase',
  'store_purchase',
  'store_cart',
])

export type ComparisonRow = {
  label: string
  member: string
  growth: string
  doneForYou: string
}

export type PlanCard = {
  id: DoctorPlanId
  name: string
  eyebrow: string
  who: string
  summary: string
  highlights: string[]
}

/** Prices and benefits for the application picker. Built on the server from the Stripe price ids. */
export type PublicTierOffer = {
  tier: DoctorPlanId
  name: string
  eyebrow: string
  summary: string
  highlights: string[]
  monthlyLabel: string
  annualLabel: string
  monthlyLong: string
  annualLong: string
  monthlyAvailable: boolean
  annualAvailable: boolean
}

export function formatPlanMoney(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`
}

export function membershipCallUrl(env: NodeJS.ProcessEnv = process.env): string {
  const value = (env.NEXT_PUBLIC_FIT_CALL_LINK || env.NEXT_PUBLIC_MEMBERSHIP_CALL_URL || DEFAULT_MEMBERSHIP_CALL).trim()
  return value || DEFAULT_MEMBERSHIP_CALL
}

export function memberPriceId(cycle: BillingCycle, env: NodeJS.ProcessEnv = process.env): string {
  const value = (env[MEMBER_PRICE_ENV[cycle]] || '').trim()
  return value.startsWith('price_') ? value : ''
}

/**
 * Words and amounts for the new Member price.
 * Call this on the server. The price id env vars are not available in the browser,
 * so a client that calls this falls back to the older public rate.
 */
export type MemberPriceCopy = {
  monthly: number
  annual: number
  monthlyLong: string
  annualLong: string
  monthlyShort: string
  annualShort: string
  monthlySlash: string
  annualSlash: string
  lockLine: string
  configured: boolean
}

export function usdMemberPriceCopy(env: NodeJS.ProcessEnv = process.env, now: number = Date.now()): MemberPriceCopy {
  const monthlyOn = Boolean(memberPriceId('monthly', env))
  const annualOn = Boolean(memberPriceId('annual', env))
  const legacy = activeUsdDoctorPlan(now)
  const member = DOCTOR_MEMBERSHIP_PRICES.member
  const monthly = monthlyOn ? member.monthly : legacy.monthly
  const annual = annualOn ? member.annual : legacy.annual
  const monthlyLong = monthlyOn ? '$99 per month' : legacy.perMonthLong
  const annualLong = annualOn ? '$990 per year' : legacy.perYearLong
  const monthlyShort = monthlyOn ? '$99' : legacy.monthlyDollars
  const monthlySlash = monthlyOn ? '$99/month' : legacy.perMonthSlash
  const annualSlash = annualOn ? '$990/year' : legacy.perYearSlash
  return {
    monthly,
    annual,
    monthlyLong,
    annualLong,
    monthlyShort,
    annualShort: annualOn ? '$990' : legacy.annualDollars,
    monthlySlash,
    annualSlash,
    lockLine: `${monthlySlash} or ${annualSlash}`,
    configured: monthlyOn || annualOn,
  }
}

export function planPriceId(plan: DoctorPlanId, cycle: BillingCycle, env: NodeJS.ProcessEnv = process.env): string {
  if (plan === 'member') return memberPriceId(cycle, env)
  return upgradePriceId(plan, cycle, env)
}

export function upgradePriceId(
  plan: UpgradePlanId,
  cycle: BillingCycle,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const value = (env[UPGRADE_PRICE_ENV[plan][cycle]] || '').trim()
  return value.startsWith('price_') ? value : ''
}

export function upgradeCheckoutReady(
  env: NodeJS.ProcessEnv = process.env,
): Record<DoctorPlanId, Record<BillingCycle, boolean>> {
  return {
    member: {
      monthly: Boolean(memberPriceId('monthly', env)),
      annual: Boolean(memberPriceId('annual', env)),
    },
    growth: {
      monthly: Boolean(upgradePriceId('growth', 'monthly', env)),
      annual: Boolean(upgradePriceId('growth', 'annual', env)),
    },
    done_for_you: {
      monthly: Boolean(upgradePriceId('done_for_you', 'monthly', env)),
      annual: Boolean(upgradePriceId('done_for_you', 'annual', env)),
    },
  }
}

export function isDoctorPlanId(value: unknown): value is DoctorPlanId {
  return value === 'member' || value === 'growth' || value === 'done_for_you'
}

export function isUpgradePlanId(value: unknown): value is UpgradePlanId {
  return value === 'growth' || value === 'done_for_you'
}

export function planFromPriceId(
  priceId: string | null | undefined,
  env: NodeJS.ProcessEnv = process.env,
): DoctorPlanId | null {
  const id = (priceId || '').trim()
  if (!id) return null
  for (const plan of DOCTOR_PLAN_IDS) {
    if (id === planPriceId(plan, 'monthly', env) || id === planPriceId(plan, 'annual', env)) return plan
  }
  return null
}

/**
 * Which ladder value to store after a Stripe event.
 * Null means leave membership_plan alone.
 * Existing doctor membership checkout (the current Pro payment) records member.
 * TV, seminars, jobs, and other products do not.
 */
export function planToRecord(
  input: {
    metadataPlan?: string | null
    metadataType?: string | null
    metadataRole?: string | null
    priceId?: string | null
    doctorMembershipCheckout?: boolean
  },
  env: NodeJS.ProcessEnv = process.env,
): DoctorPlanId | null {
  if (input.metadataRole === 'student') return null
  const type = (input.metadataType || '').trim()
  if (NON_PLAN_TYPES.has(type)) return null
  const raw = (input.metadataPlan || '').trim()
  if (isUpgradePlanId(raw)) return raw
  const fromPrice = planFromPriceId(input.priceId, env)
  if (fromPrice) return fromPrice
  if (raw === 'member') return 'member'
  if (type === 'doctor_membership_plan') return null
  if (input.doctorMembershipCheckout) return 'member'
  return null
}

export function isMissingMembershipPlanColumn(
  error: { code?: string | null; message?: string | null } | null | undefined,
): boolean {
  if (!error) return false
  const message = error.message || ''
  const mentions = /membership_plan/i.test(message)
  if (error.code === '42703' || error.code === 'PGRST204') return mentions || message.trim() === ''
  return mentions && /does not exist|schema cache|could not find/i.test(message)
}

export function planDisplayName(plan: string | null | undefined): string | null {
  if (plan === 'member') return 'Member'
  if (plan === 'growth') return 'Growth'
  if (plan === 'done_for_you') return 'Done For You'
  return null
}

/** Portal line. Keeps the member's own price label and adds the level when we know it. */
export function membershipHeadline(input: {
  isFounder: boolean
  priceLabel: string | null
  accessTier: string | null
  plan: string | null | undefined
}): string {
  const level = planDisplayName(input.plan)
  if (input.isFounder) {
    if (level && level !== 'Member') return `Founding member, ${level}`
    return 'Founding member'
  }
  const price = input.priceLabel || (input.accessTier === 'pro' ? 'Pro' : 'Free')
  if (level) return `${level}, ${price}`
  return price
}

export function upgradeCheckoutFields(input: {
  plan: DoctorPlanId
  billing: BillingCycle
  priceId: string
  userId: string | null
  siteUrl: string
  /** Presentment currency. USD is omitted so US checkout stays on the price default. */
  currency?: string | null
}): {
  mode: 'subscription'
  line_items: { price: string; quantity: number }[]
  success_url: string
  cancel_url: string
  client_reference_id?: string
  metadata: Record<string, string>
  subscription_data: { metadata: Record<string, string> }
  currency?: string
} {
  const site = input.siteUrl.replace(/\/$/, '')
  const metadata: Record<string, string> = {
    type: 'doctor_membership_plan',
    plan: input.plan,
    billing: input.billing,
    priceId: input.priceId,
  }
  if (input.userId) metadata.userId = input.userId
  const presentment = (input.currency || 'USD').trim().toLowerCase()
  if (presentment && presentment !== 'usd') metadata.currency = presentment
  const success = input.userId
    ? `${site}/doctor/dashboard?upgraded=true`
    : `${site}/get-started?source=pricing_${input.plan}&checkout=success`
  return {
    mode: 'subscription',
    line_items: [{ price: input.priceId, quantity: 1 }],
    success_url: success,
    cancel_url: `${site}/pricing/doctors?checkout=canceled`,
    ...(input.userId ? { client_reference_id: input.userId } : {}),
    metadata,
    subscription_data: { metadata: { ...metadata } },
    ...(presentment && presentment !== 'usd' ? { currency: presentment } : {}),
  }
}

const OFFER_CURRENCIES = ['USD', 'CAD', 'AUD', 'GBP', 'NZD', 'EUR', 'AED'] as const
export type OfferCurrency = (typeof OFFER_CURRENCIES)[number]

export function publicTierOffers(env: NodeJS.ProcessEnv = process.env, currency: string = 'USD'): PublicTierOffer[] {
  const code = (OFFER_CURRENCIES as readonly string[]).includes(currency) ? currency as DoctorCurrency : 'USD'
  const memberCopy = usdMemberPriceCopy(env)
  return PLAN_CARDS.map((card) => {
    const price = DOCTOR_MEMBERSHIP_PRICES[card.id]
    const monthlyOn = Boolean(planPriceId(card.id, 'monthly', env))
    const annualOn = Boolean(planPriceId(card.id, 'annual', env))
    const memberFallback = card.id === 'member'
    const localMonthly = code === 'USD' ? null : localTierSlash(code, card.id, 'monthly')
    const localAnnual = code === 'USD' ? null : localTierSlash(code, card.id, 'annual')
    const localMonthlyLong = code === 'USD' ? null : localTierLabel(code, card.id, 'monthly')
    const localAnnualLong = code === 'USD' ? null : localTierLabel(code, card.id, 'annual')
    const monthlyAmount = formatPlanMoney(price.monthly)
    const annualAmount = formatPlanMoney(price.annual)
    return {
      tier: card.id,
      name: card.name,
      eyebrow: card.eyebrow,
      summary: card.summary,
      highlights: card.highlights.slice(0, 4),
      monthlyLabel: localMonthly || (monthlyOn ? `${monthlyAmount}/mo` : memberFallback ? memberCopy.monthlySlash : `${monthlyAmount}/mo`),
      annualLabel: localAnnual || (annualOn ? `${annualAmount}/yr` : memberFallback ? memberCopy.annualSlash : `${annualAmount}/yr`),
      monthlyLong: localMonthlyLong || (monthlyOn ? `${monthlyAmount} per month` : memberFallback ? memberCopy.monthlyLong : `${monthlyAmount} per month`),
      annualLong: localAnnualLong || (annualOn ? `${annualAmount} per year` : memberFallback ? memberCopy.annualLong : `${annualAmount} per year`),
      monthlyAvailable: monthlyOn || memberFallback,
      annualAvailable: annualOn || memberFallback,
    }
  })
}

export function tierOffersByCurrency(env: NodeJS.ProcessEnv = process.env): Record<OfferCurrency, PublicTierOffer[]> {
  return Object.fromEntries(OFFER_CURRENCIES.map((currency) => [currency, publicTierOffers(env, currency)])) as Record<OfferCurrency, PublicTierOffer[]>
}

export const PLAN_CARDS: PlanCard[] = [
  {
    id: 'member',
    name: 'Member',
    eyebrow: 'Start here',
    who: 'Every new doctor. You want patients to find you, and you want to be part of a real community, not just a name on a site.',
    summary: 'We promote you. You see patients.',
    highlights: [
      'Your page on neurochiro.co, plus the member portal',
      'Patient matching with text and email lead alerts',
      'Dr. Ray promotes you on 4 platforms every week for 12 months',
      'Spotlight interview and The Weekly Adjustment Live',
      'Your Spotlight is cut and posted on NeuroChiro accounts, with NeuroChiro branding. You do not get the clip files.',
      'Practice Growth Report and the Inside NeuroChiro email',
      'Care plan generator and patient workshop kits, included as they are today',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    eyebrow: 'You post it',
    who: 'Doctors who like posting themselves and do not have time to design and write it.',
    summary: 'We make it. You post it.',
    highlights: [
      'Everything in Member',
      '8 branded graphics and captions a month, in your name',
      'Spotlight content pack in your Google Drive: clips with captions, quote graphics, a carousel, and story posts',
      'Priority patient matching: first in line among equally good fits',
      'NeuroChiro TV Basic included',
      'Monthly Growth Lab group call with Dr. Ray',
      'A monthly feature on NeuroChiro, plus a story and a city Highlight',
    ],
  },
  {
    id: 'done_for_you',
    name: 'Done For You',
    eyebrow: 'We post it',
    who: 'Busy doctors who know they should be on social media and never get to it.',
    summary: 'We make it and we post it.',
    highlights: [
      'Everything in Growth',
      'About 30 posts a month: about 20 graphics and carousels, plus 8 to 10 short videos',
      'Graphics on Instagram and Facebook. Videos on Instagram, Facebook, TikTok, and YouTube Shorts',
      'Weekly Google Business Profile posts',
      'You approve a monthly content calendar once, then we post',
      'NeuroChiro TV Custom included, monthly results report, and Featured Doctor of your city',
    ],
  },
]

export const COMPARISON_ROWS: ComparisonRow[] = [
  { label: 'Your page on neurochiro.co', member: 'Yes', growth: 'Yes', doneForYou: 'Yes' },
  { label: 'Member portal', member: 'Yes', growth: 'Yes', doneForYou: 'Yes' },
  {
    label: 'Patient matching with text and email alerts',
    member: 'Yes',
    growth: 'Priority: first in line among equally good fits',
    doneForYou: 'Top priority in your area',
  },
  {
    label: 'Dr. Ray promotes you on 4 platforms every week for 12 months',
    member: 'Yes',
    growth: 'Yes',
    doneForYou: 'Yes',
  },
  {
    label: 'Spotlight interview and The Weekly Adjustment Live',
    member: 'Yes',
    growth: 'Yes',
    doneForYou: 'Yes',
  },
  {
    label: 'Your Spotlight, cut into clips',
    member: 'Posted on NeuroChiro accounts. You do not get the files.',
    growth: 'Full content pack in your Google Drive',
    doneForYou: 'Content pack posted for you, plus reels from your footage',
  },
  {
    label: 'Practice Growth Report and Inside NeuroChiro email',
    member: 'Yes',
    growth: 'Yes',
    doneForYou: 'Yes',
  },
  {
    label: 'Partner perks',
    member: 'Included',
    growth: 'Early access to new perks',
    doneForYou: 'First pick of Doctor-Tested trials',
  },
  {
    label: 'Verified badge, certificate, and window decal',
    member: 'Yes',
    growth: 'Yes',
    doneForYou: 'Yes',
  },
  {
    label: 'NeuroChiro TV',
    member: 'Member price',
    growth: 'Basic included',
    doneForYou: 'Custom included',
  },
  {
    label: 'Featured job posts',
    member: '1 a year',
    growth: '3 a year',
    doneForYou: 'Unlimited. We write them.',
  },
  {
    label: 'Branded graphics and captions',
    member: 'No',
    growth: '8 a month, in your name',
    doneForYou: 'Posted for you',
  },
  {
    label: 'Growth Lab group call with Dr. Ray',
    member: 'No',
    growth: 'Monthly',
    doneForYou: 'Monthly',
  },
  {
    label: 'Feature on NeuroChiro',
    member: 'Weekly promotion rotation',
    growth: 'Monthly feature, a story, and a city Highlight',
    doneForYou: 'Monthly collab post, Spotlight collab reel, pinned in your city Highlight',
  },
  {
    label: 'We run your social accounts',
    member: 'No',
    growth: 'No. You post what we make.',
    doneForYou: 'Yes. About 30 posts a month.',
  },
  {
    label: 'Google Business Profile posts',
    member: 'No',
    growth: 'No',
    doneForYou: 'Weekly',
  },
  {
    label: 'Monthly results report',
    member: 'No',
    growth: 'No',
    doneForYou: 'Posts, reach, and new patient inquiries',
  },
  {
    label: 'Featured Doctor of your city',
    member: 'No',
    growth: 'No',
    doneForYou: 'Yes. One per city.',
  },
  {
    label: 'Care plan generator and patient workshop kits',
    member: 'Yes, as they are today',
    growth: 'Yes',
    doneForYou: 'Yes',
  },
]

export const GROWTH_BRAND_KIT = [
  'Logo, ideally a PNG with a transparent background',
  'Brand colors (hex codes), or we pull them from your website',
  'Fonts if you have them. If not, one clean font, kept consistent',
  '5 to 10 photos of you, the office, and patients being adjusted, with permission to use them',
  'Social handle, practice name, website, and city for each graphic footer',
  'Voice notes: your niche, your tone, and anything you will not say',
  'Written patient consent for any patient win or testimonial',
]

export const GROWTH_BRAND_KIT_NOTE =
  'We collect this once at Growth signup. The 8 graphics a month rotate education tips, myth busters, patient wins (with consent only), office hours or holiday notices, and a find-us-on-neurochiro.co post. Captions are written in your voice and delivered ready to post. Growth does not include posting. Done For You does.'

export const DONE_FOR_YOU_NOTES = [
  'Limited to 10 founding doctors, one per city.',
  'You approve a monthly content calendar once. Then we post.',
  'The agreement requires 3 clips a month from you. Spotlight cuts and reels built from your photos fill the rest of the videos.',
  'Graphics go to Instagram and Facebook. Videos go to Instagram, Facebook, TikTok, and YouTube Shorts.',
  'Weekly posts go on your Google Business Profile.',
]

export function publicMembershipCopy(): string[] {
  const prices = (Object.keys(DOCTOR_MEMBERSHIP_PRICES) as DoctorPlanId[]).flatMap((id) => {
    const price = DOCTOR_MEMBERSHIP_PRICES[id]
    return [formatPlanMoney(price.monthly), formatPlanMoney(price.annual)]
  })
  return [
    ...prices,
    ...PLAN_CARDS.flatMap((card) => [card.name, card.eyebrow, card.who, card.summary, ...card.highlights]),
    ...COMPARISON_ROWS.flatMap((row) => [row.label, row.member, row.growth, row.doneForYou]),
    ...GROWTH_BRAND_KIT,
    GROWTH_BRAND_KIT_NOTE,
    ...DONE_FOR_YOU_NOTES,
    'Get found. Grow it yourself. Or let us do it for you.',
    'Students stay on their own $33 a month membership.',
  ]
}
