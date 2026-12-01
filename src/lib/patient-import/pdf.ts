import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { isListBlock, isTableBlock, type AgreementBlock } from './agreement-text.ts'
import { AGREEMENT_TITLE, AGREEMENT_VERSION, NEUROCHIRO_SIGNER } from './agreement.ts'

export type SignedRecord = {
  practiceLegalName: string
  clinicName: string
  signerName: string
  signerTitle: string
  signerEmail: string
  coveredEntity: string
  confirmations: string[]
  acceptedAtEt: string
  ipAddress: string
  userAgent: string
  userId: string
  agreementSha256: string
  agreementId: string
}

const NAVY = rgb(30 / 255, 45 / 255, 59 / 255)
const TEAL = rgb(14 / 255, 133 / 255, 122 / 255)
const INK = rgb(21 / 255, 32 / 255, 43 / 255)
const MUTED = rgb(91 / 255, 103 / 255, 115 / 255)
const W = 612
const H = 792
const M = 54

export function winAnsi(value: string): string {
  const map: Record<string, string> = { '\u2013': '-', '\u2014': '-', '\u2018': "'", '\u2019': "'", '\u201C': '"', '\u201D': '"', '\u2026': '...', '\u2022': '-', '\u2610': '[ ]' }
  return Array.from(value).map((ch) => {
    if (map[ch]) return map[ch]
    const code = ch.codePointAt(0) || 0
    if (code === 9 || code === 10 || code === 13) return ' '
    if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255)) return ch
    return '?'
  }).join('')
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = winAnsi(text).split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue }
    if (line) lines.push(line)
    line = word
  }
  if (line) lines.push(line)
  return lines
}

class Writer {
  page!: PDFPage
  y = 0
  pageNo = 0
  constructor(private doc: PDFDocument, private font: PDFFont, private bold: PDFFont, private footer: string) { this.newPage() }
  newPage() {
    this.page = this.doc.addPage([W, H])
    this.pageNo++
    this.y = H - M
    this.page.drawText(winAnsi(`${this.footer} | Page ${this.pageNo}`), { x: M, y: 28, size: 7.5, font: this.font, color: MUTED })
  }
  ensure(h: number) { if (this.y - h < M) this.newPage() }
  text(value: string, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; indent?: number; gap?: number } = {}) {
    const size = opts.size ?? 9.5
    const font = opts.bold ? this.bold : this.font
    const indent = opts.indent ?? 0
    const plain = value.replace(/\*\*/g, '')
    const lines = wrap(plain, font, size, W - 2 * M - indent)
    for (const line of lines) {
      this.ensure(size + 3)
      this.page.drawText(line, { x: M + indent, y: this.y - size, size, font, color: opts.color ?? INK })
      this.y -= size + 3
    }
    this.y -= opts.gap ?? 4
  }
}

export async function renderAgreementPdf(blocks: AgreementBlock[], signed: SignedRecord | null): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(AGREEMENT_TITLE)
  doc.setAuthor('Aligned Ventures, LLC d/b/a NeuroChiro')
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const footer = `NeuroChiro | neurochiro.co | ${AGREEMENT_TITLE} | ${AGREEMENT_VERSION}${signed ? ` | Agreement ${signed.agreementId}` : ' | Unsigned copy'}`
  const w = new Writer(doc, font, bold, footer)
  w.text('NEUROCHIRO', { size: 18, bold: true, color: TEAL, gap: 2 })
  w.text('PRACTICE MEMBER DATA AGREEMENT', { size: 13, bold: true, color: NAVY, gap: 2 })
  w.text('with Business Associate Addendum (Exhibit A) and Patient File Template (Exhibit B)', { size: 9, color: MUTED, gap: 10 })
  for (const block of blocks) {
    if (block.kind === 'h1') { w.ensure(40); w.y -= 6; w.text(block.value.toUpperCase(), { size: 11, bold: true, color: TEAL }) }
    else if (block.kind === 'h2') { w.ensure(30); w.text(block.value, { size: 10, bold: true, color: NAVY }) }
    else if (block.kind === 'p') w.text(block.value)
    else if (isListBlock(block) && block.kind !== 'ol') block.value.forEach((v) => w.text(v.startsWith('•') ? v.replace(/^•\s*/, '- ') : `- ${v}`, { indent: 10, gap: 2 }))
    else if (isListBlock(block)) block.value.forEach((v) => w.text(v, { indent: 10, gap: 2 }))
    else if (isTableBlock(block)) block.value.forEach((row, i) => w.text(row.join('  |  '), { indent: 10, gap: 1, bold: i === 0, size: 8.5 }))
  }
  w.newPage()
  w.text('SIGNATURE PAGE', { size: 13, bold: true, color: TEAL, gap: 8 })
  if (!signed) {
    w.text('This is an unsigned copy for review. Offices sign by click-to-accept inside the NeuroChiro doctor portal.', { color: MUTED })
  } else {
    const rows: [string, string][] = [
      ['Practice legal name', signed.practiceLegalName],
      ['Clinic name', signed.clinicName],
      ['HIPAA covered entity', signed.coveredEntity === 'yes' ? 'Yes' : signed.coveredEntity === 'no' ? 'No' : 'Not sure'],
      ['Signed by', `${signed.signerName}, ${signed.signerTitle}`],
      ['Signer email', signed.signerEmail],
      ['Signature', `/s/ ${signed.signerName} (typed electronic signature)`],
      ['Date and time', signed.acceptedAtEt],
      ['NeuroChiro', `${NEUROCHIRO_SIGNER} (countersigned electronically on acceptance)`],
    ]
    for (const [k, v] of rows) w.text(`${k}: ${v}`)
    w.y -= 4
    w.text('Confirmed by the signer:', { bold: true })
    signed.confirmations.forEach((c) => w.text(`[x] ${c}`, { indent: 10, gap: 2 }))
    w.y -= 6
    w.text('Electronic acceptance record', { bold: true, color: NAVY })
    const rec: [string, string][] = [
      ['Agreement version', AGREEMENT_VERSION],
      ['Agreement ID', signed.agreementId],
      ['Text fingerprint (SHA-256)', signed.agreementSha256],
      ['Portal user ID', signed.userId],
      ['IP address', signed.ipAddress || 'unknown'],
      ['Browser', signed.userAgent || 'unknown'],
    ]
    for (const [k, v] of rec) w.text(`${k}: ${v}`, { size: 8.5 })
  }
  return doc.save()
}
