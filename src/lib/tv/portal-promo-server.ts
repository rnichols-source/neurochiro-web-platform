import 'server-only'

import { unstable_cache } from 'next/cache'
import { createAdminClient } from '@/lib/supabase-admin'
import { currentFoundingState } from './founding-count.ts'
import { foundingState } from './founding.ts'
import { tvForDoctor } from './store.ts'
import {
  TV_PORTAL_PROMO_HREF,
  TV_PORTAL_PROMO_TOOL,
  foundingOpenByDate,
  foundingOpenForPromo,
  isTvPortalPromoEnabled,
  memberMaySeeTvPromo,
  officeHasTv,
  readPromoRecord,
  showBanner,
  showModal,
  tvPromoCopy,
  type TvPromoRecord,
  type TvPromoView,
} from './portal-promo.ts'

export type TvPromoGateInput = {
  userId: string
  email: string | null
  doctorId: string
  approved: boolean
  applicationGate: string | null
  tier: string
  status: string
}

/**
 * Founding open/closed for the promo. Cached for 10 minutes so portal pages do not sweep Stripe.
 * A throw or an unknown count falls back to the close date. The spots-left number is never shown.
 */
const loadFoundingState = unstable_cache(
  async () => {
    try {
      return await currentFoundingState()
    } catch {
      return foundingState(null)
    }
  },
  ['tv-portal-promo-founding-v1'],
  { revalidate: 600 },
)

async function lookupHasTv(doctorId: string, email: string | null): Promise<boolean | null> {
  try {
    // tvForDoctor returns an empty list when the table is missing. A thrown error hides the promo.
    const rows = await tvForDoctor(doctorId, email)
    return officeHasTv(rows)
  } catch {
    return null
  }
}

async function lookupRecord(userId: string): Promise<TvPromoRecord | null> {
  // Same admin read the portal already uses for per-user tool data. Users write their own row through saveToolData.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any
  const row = await admin.from('doctor_tool_data').select('data').eq('user_id', userId).eq('tool', TV_PORTAL_PROMO_TOOL).maybeSingle()
  if (row.error || !row.data) return null
  return readPromoRecord(row.data.data)
}

/** Null when this person should not see the promo, or when both the banner and the pop-up are already hidden. */
export async function loadPortalTvPromo(input: TvPromoGateInput): Promise<TvPromoView | null> {
  const eligible = memberMaySeeTvPromo({
    enabled: isTvPortalPromoEnabled(),
    hasDoctor: Boolean(input.doctorId),
    approved: input.approved,
    applicationGate: input.applicationGate,
    tier: input.tier,
    status: input.status,
    hasTv: false,
  })
  if (!eligible) return null

  const hasTv = await lookupHasTv(input.doctorId, input.email)
  if (hasTv !== false) return null

  let record: TvPromoRecord | null = null
  try {
    record = await lookupRecord(input.userId)
  } catch {
    record = null
  }

  const now = new Date()
  const banner = showBanner(record, now)
  const modal = showModal(record)
  if (!banner && !modal) return null

  let foundingOpen = foundingOpenByDate(now)
  try {
    foundingOpen = foundingOpenForPromo(await loadFoundingState(), now)
  } catch {
    foundingOpen = foundingOpenByDate(now)
  }

  return {
    copy: tvPromoCopy(foundingOpen, now),
    href: TV_PORTAL_PROMO_HREF,
    showBanner: banner,
    showModal: modal,
    blockModal: Boolean(input.applicationGate),
    record,
  }
}
