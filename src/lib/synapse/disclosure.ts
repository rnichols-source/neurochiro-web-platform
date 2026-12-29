/**
 * Member-facing partner labels. They use the package name on /marketplace/pricing.
 * Internal seat tiers still exist for older records: 'ally', 'anchor', 'founding',
 * and 'performance'. Public copy now says NeuroChiro Partner, or Category Lock
 * partner when a lane is locked.
 */
export type PartnerTierKind = 'anchor' | 'ally' | 'founding' | 'performance' | 'partner'
export type DisclosureKind = PartnerTierKind | 'sponsored' | 'proof-panel'

export function partnerTierLabel(kind: PartnerTierKind): string {
  if (kind === 'anchor') return 'Category Lock partner'
  return 'NeuroChiro Partner'
}

/** Seat tier from the database to a label kind. Unknown or missing seats are plain partners. */
export function partnerKindFromSeat(tier: string | null | undefined): PartnerTierKind {
  if (tier === 'ally' || tier === 'anchor' || tier === 'founding' || tier === 'performance') return tier
  return 'partner'
}

export function disclosureText(kind: DisclosureKind): string {
  if (kind === 'sponsored') return 'Sponsored · Paid partnership with NeuroChiro'
  if (kind === 'proof-panel') return 'Doctors in this panel received product at no cost.'
  if (kind === 'partner') return 'NeuroChiro partner. Members get a partner discount.'
  return `${partnerTierLabel(kind)} · Paid partner. NeuroChiro is paid for this placement; members get a partner discount.`
}

export function socialDisclosure(vendorName: string): string {
  return `Paid partnership: ${vendorName} × NeuroChiro · neurochiro.co`
}
