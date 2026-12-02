/**
 * Join links on marketing pages. Join buttons go to the normal Stripe Payment Link with the old tracking reference,
 * so existing links and tracking keep working. An internal path (if one is ever configured) gets ?source= instead.
 */
export function joinHref(base: string, source: string): string {
  if (!base) return '#'
  if (base.startsWith('/')) return `${base}${base.includes('?') ? '&' : '?'}source=${encodeURIComponent(source)}`
  return `${base}${base.includes('?') ? '&' : '?'}client_reference_id=pro_${source}`
}
