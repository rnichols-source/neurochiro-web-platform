import { TvPromo } from '@/components/doctor/TvPromo'
import { loadPortalTvPromo, type TvPromoGateInput } from '@/lib/tv/portal-promo-server'

/** Server reads for the member portal promo. Renders nothing for everyone else. */
export async function TvPromoGate(input: TvPromoGateInput) {
  const view = await loadPortalTvPromo(input)
  if (!view) return null
  return <TvPromo {...view} />
}
