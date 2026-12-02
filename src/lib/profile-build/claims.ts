/**
 * Copy rules for anything the profile build writes to a public listing.
 * Pure on purpose: no server-only imports, so tests can run it directly.
 */

/** A sentence matching any of these is dropped, never rewritten. */
const BLOCKED_SENTENCE: RegExp[] = [
  /alignlife/i,
  /perfect storm/i,
  /\bcur(?:e|es|ed|ing)\b/i,
  /\bguarantee[sd]?\b/i,
  /\bmiracles?\b/i,
  /\b100\s?%/,
  /\b(?:drop|ditch|quit|stop|get off|come off|wean off|replace)\b[^.]{0,24}\b(?:meds?|medications?|prescriptions?|drugs)\b/i,
  /\b(?:reverses?|reversing|eliminates?|eliminating|heals?|healing|treats?|treating)\b[^.]{0,30}\b(?:cancer|diabetes|autism|adhd|asthma|epilepsy|disease|diseases)\b/i,
]

export function hasBlockedClaim(value: string): boolean {
  return BLOCKED_SENTENCE.some((pattern) => pattern.test(value))
}

/** Em and en dashes become a hyphen inside a range and a comma between clauses. */
export function removeDashes(value: string): string {
  return value
    .replace(/\s+[—–]\s+/g, ', ')
    .replace(/\s*[—–]\s*/g, '-')
}

/** Public copy says "patients". Anything that says "community members" is swapped. */
export function sayPatients(value: string): string {
  return value
    .replace(/\bcommunity members'/gi, (word) => (word[0] === 'C' ? "Patients'" : "patients'"))
    .replace(/\bcommunity members\b/gi, (word) => (word[0] === 'C' ? 'Patients' : 'patients'))
    .replace(/\bcommunity member's\b/gi, (word) => (word[0] === 'C' ? "Patient's" : "patient's"))
    .replace(/\bcommunity member\b/gi, (word) => (word[0] === 'C' ? 'Patient' : 'patient'))
}

export type CleanedCopy = { text: string; droppedSentences: number }

export function cleanCopy(value: string): CleanedCopy {
  const swapped = sayPatients(removeDashes(value || ''))
  const sentences = swapped.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter(Boolean)
  const kept = sentences.filter((sentence) => !hasBlockedClaim(sentence))
  return {
    text: kept.join(' ').replace(/\s+/g, ' ').trim(),
    droppedSentences: sentences.length - kept.length,
  }
}

/** Short items (a highlight, an amenity). Returns '' when the whole item is blocked. */
export function cleanLine(value: string, max: number): string {
  const cleaned = cleanCopy(value)
  if (cleaned.droppedSentences > 0) return ''
  return cleaned.text.slice(0, max).trim()
}
