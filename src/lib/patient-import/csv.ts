import { MAX_ROWS_PER_FILE } from './policy.ts'

/** The only columns a patient file may contain. Anything else rejects the whole file. */
export const ALLOWED_COLUMNS = [
  'first_name',
  'last_name',
  'email',
  'mobile_phone',
  'zip_code',
  'sms_consent',
  'sms_consent_date',
] as const

export type AllowedColumn = (typeof ALLOWED_COLUMNS)[number]
export const REQUIRED_COLUMNS: AllowedColumn[] = ['first_name', 'last_name', 'email']

export const TEMPLATE_CSV = `${ALLOWED_COLUMNS.join(',')}\nJordan,Sample,jordan@example.com,(864) 555-0100,29650,yes,2026-10-14\nCasey,Example,casey@example.com,,29651,,\n`

export type PatientRow = {
  first_name: string
  last_name: string
  email: string
  mobile_phone: string | null
  zip_code: string | null
  sms_consent: boolean
  sms_consent_date: string | null
}

export type RowProblem = { line: number; reason: string }

export type FileResult =
  | { ok: false; error: string }
  | { ok: true; rows: PatientRow[]; problems: RowProblem[]; duplicates: number }

/** Small RFC 4180 parser: commas, quotes, doubled quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += ch
      continue
    }
    if (ch === '"') { quoted = true; continue }
    if (ch === ',') { row.push(field); field = ''; continue }
    if (ch === '\r') continue
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue }
    field += ch
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s-]+/g, '_')
}

function cleanName(value: string): string | null {
  const v = value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim()
  if (!v || v.length > 60) return null
  if (/[<>@\d]/.test(v)) return null
  return v
}

const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i

export function normalizeEmail(value: string): string | null {
  const v = value.trim().toLowerCase()
  if (!v || v.length > 200 || !EMAIL_RE.test(v)) return null
  return v
}

/** US and Canada mobile numbers to +1XXXXXXXXXX. */
export function normalizeMobile(value: string): string | null {
  const digits = value.replace(/\D/g, '')
  const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  if (ten.length !== 10) return null
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(ten)) return null
  return `+1${ten}`
}

export function normalizeZip(value: string): string | null {
  const v = value.trim().toUpperCase()
  if (/^\d{5}(-\d{4})?$/.test(v)) return v.slice(0, 5)
  if (/^[A-Z]\d[A-Z] ?\d[A-Z]\d$/.test(v)) return v.replace(/^(...)\s?(...)$/, '$1 $2')
  return null
}

function parseYes(value: string): boolean | null {
  const v = value.trim().toLowerCase()
  if (v === '' || v === 'no' || v === 'n' || v === 'false' || v === '0') return false
  if (v === 'yes' || v === 'y' || v === 'true' || v === '1') return true
  return null
}

/** YYYY-MM-DD or M/D/YYYY, not in the future. Returns YYYY-MM-DD. */
export function parseConsentDate(value: string, now: Date): string | null {
  const v = value.trim()
  let y: number, m: number, d: number
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v)
  if (match) { y = +match[1]; m = +match[2]; d = +match[3] } else {
    match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v)
    if (!match) return null
    m = +match[1]; d = +match[2]; y = +match[3]
  }
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null
  if (y < 2000) return null
  if (date.getTime() > now.getTime() + 24 * 60 * 60 * 1000) return null
  return date.toISOString().slice(0, 10)
}

/**
 * Validates a patient file in the browser (and again on the server for the parsed rows).
 * Extra columns reject the whole file, so unexpected data never leaves the office's computer.
 */
export function validatePatientFile(text: string, now: Date = new Date(), maxRows = MAX_ROWS_PER_FILE): FileResult {
  const table = parseCsv(text)
  if (!table.length) return { ok: false, error: 'The file is empty.' }
  const header = table[0].map(normalizeHeader)
  const unknown = header.filter((h) => !(ALLOWED_COLUMNS as readonly string[]).includes(h))
  if (unknown.length) {
    return { ok: false, error: `Remove these columns, then upload again: ${unknown.map((u) => u || '(blank header)').join(', ')}. Only ${ALLOWED_COLUMNS.join(', ')} are allowed.` }
  }
  const dupHeader = header.find((h, i) => header.indexOf(h) !== i)
  if (dupHeader) return { ok: false, error: `The column ${dupHeader} appears twice.` }
  const missing = REQUIRED_COLUMNS.filter((c) => !header.includes(c))
  if (missing.length) return { ok: false, error: `Add these columns: ${missing.join(', ')}.` }
  const body = table.slice(1)
  if (!body.length) return { ok: false, error: 'The file has a header row but no patients.' }
  if (body.length > maxRows) return { ok: false, error: `Upload at most ${maxRows} patients per file. This file has ${body.length}.` }
  return validateRows(body.map((cells) => {
    const record: Record<string, string> = {}
    header.forEach((h, i) => { record[h] = (cells[i] ?? '').trim() })
    return record
  }), now, 2)
}

/** Shared by the browser and the server action. firstLine is the file line of the first row. */
export function validateRows(records: Record<string, unknown>[], now: Date = new Date(), firstLine = 1): FileResult {
  if (records.length > MAX_ROWS_PER_FILE) return { ok: false, error: `Upload at most ${MAX_ROWS_PER_FILE} patients per file.` }
  const rows: PatientRow[] = []
  const problems: RowProblem[] = []
  const seen = new Set<string>()
  let duplicates = 0
  records.forEach((raw, index) => {
    const line = firstLine + index
    const keys = Object.keys(raw || {})
    if (keys.some((k) => !(ALLOWED_COLUMNS as readonly string[]).includes(k))) {
      problems.push({ line, reason: 'has a column that is not allowed' })
      return
    }
    const get = (k: AllowedColumn) => String((raw as Record<string, unknown>)[k] ?? '').trim()
    const first = cleanName(get('first_name'))
    const last = cleanName(get('last_name'))
    if (!first || !last) { problems.push({ line, reason: 'needs a first and last name (letters only)' }); return }
    const email = normalizeEmail(get('email'))
    if (!email) { problems.push({ line, reason: 'needs a valid email' }); return }
    if (seen.has(email)) { duplicates++; return }
    let mobile: string | null = null
    if (get('mobile_phone')) {
      mobile = normalizeMobile(get('mobile_phone'))
      if (!mobile) { problems.push({ line, reason: 'mobile_phone is not a valid US or Canada number' }); return }
    }
    let zip: string | null = null
    if (get('zip_code')) {
      zip = normalizeZip(get('zip_code'))
      if (!zip) { problems.push({ line, reason: 'zip_code is not a valid ZIP or postal code' }); return }
    }
    const consent = parseYes(get('sms_consent'))
    if (consent === null) { problems.push({ line, reason: 'sms_consent must be "yes" or blank' }); return }
    let consentDate: string | null = null
    if (consent) {
      if (!mobile) { problems.push({ line, reason: 'sms_consent is "yes" but there is no mobile_phone' }); return }
      consentDate = parseConsentDate(get('sms_consent_date'), now)
      if (!consentDate) { problems.push({ line, reason: 'sms_consent is "yes" but sms_consent_date is missing or not a real past date' }); return }
    }
    seen.add(email)
    rows.push({
      first_name: first,
      last_name: last,
      email,
      mobile_phone: mobile,
      zip_code: zip,
      sms_consent: consent,
      sms_consent_date: consentDate,
    })
  })
  return { ok: true, rows, problems, duplicates }
}
