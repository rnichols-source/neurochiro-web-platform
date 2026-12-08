import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import {
  AGREEMENT_TITLE,
  agreementIntroForVersion,
  agreementSectionsForVersion,
  planSummary,
  type AgreementPlan,
} from './text.ts'

export type SignedRecord = {
  id: string
  agreementVersion: string
  agreementHash: string
  signedPayloadHash?: string | null
  fullName: string
  credentials: string | null
  practiceName: string
  email: string
  phone: string
  address: string
  city: string | null
  state: string | null
  postalCode: string | null
  country: string
  website?: string | null
  instagram?: string | null
  licenseNumber?: string | null
  licenseStates?: string | null
  plan: AgreementPlan
  priceLabel: string
  signedName: string
  signatureMethod: 'typed' | 'drawn'
  signatureImage: string | null
  signedAt: string
  ip: string | null
  userAgent?: string | null
  agreed?: boolean
  esignConsent?: boolean
  initialRenewal?: boolean
  initialLikeness?: boolean
  initialLiability?: boolean
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** "December 2, 2026 at 8:18 AM ET" */
export function signedAtLabel(iso: string): string {
  const date = new Date(iso)
  const day = date.toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' })
  const time = date.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' })
  return `${day} at ${time} ET`
}

export function addressLine(record: Pick<SignedRecord, 'address' | 'city' | 'state' | 'postalCode' | 'country'>): string {
  const cityLine = [record.city, [record.state, record.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  return [record.address, cityLine, record.country && record.country !== 'US' ? record.country : ''].filter(Boolean).join(', ')
}

function signatureRows(record: SignedRecord): Array<[string, string]> {
  return [
    ['Member', `${record.fullName}${record.credentials ? `, ${record.credentials}` : ''}`],
    ['Practice', record.practiceName],
    ['Address', addressLine(record)],
    ['Email', record.email],
    ['Phone', record.phone],
    ['Website', record.website || ''],
    ['Instagram', record.instagram || ''],
    ['License', [record.licenseNumber, record.licenseStates].filter(Boolean).join(' / ')],
    ['Plan', planSummary(record.plan, record.priceLabel)],
    ['Signed by', `${record.signedName} (${record.signatureMethod === 'drawn' ? 'typed and drawn' : 'typed'} electronic signature)`],
    ['Signed on', signedAtLabel(record.signedAt)],
    ['Agreement', `Version ${record.agreementVersion}, record ${record.id}`],
  ].filter((row): row is [string, string] => Boolean(row[1]))
}

/** DocuSign-style certificate of completion printed on the last page of the signed copy. */
export function certificateRows(record: SignedRecord): Array<[string, string]> {
  const yesNo = (value: boolean | undefined) => (value === false ? 'No' : 'Yes')
  return [
    ['Record ID', record.id],
    ['Agreement', `${AGREEMENT_TITLE}, version ${record.agreementVersion}`],
    ['Agreement text SHA-256', record.agreementHash],
    ['Signed record SHA-256', record.signedPayloadHash || ''],
    ['Signer name', record.fullName],
    ['Signer email', record.email],
    ['Typed signature', record.signedName],
    ['Signature method', record.signatureMethod === 'drawn' ? 'Typed name and drawn signature' : 'Typed name'],
    ['I agree', yesNo(record.agreed)],
    ['Consent to sign electronically', yesNo(record.esignConsent)],
    ['Acknowledgments initialed', [
      record.initialRenewal ? 'automatic renewal and 6-month commitment' : '',
      record.initialLikeness ? 'name and likeness license' : '',
      record.initialLiability ? 'limitation of liability and indemnification' : '',
    ].filter(Boolean).join('; ') || ''],
    ['Signed on', signedAtLabel(record.signedAt)],
    ['IP address', record.ip || 'Not recorded'],
    ['Browser', (record.userAgent || 'Not recorded').slice(0, 240)],
  ]
}

/** HTML body for the signed copy email. Wrap with wrapEmail before sending. */
export function signedCopyHtml(record: SignedRecord): string {
  const intro = agreementIntroForVersion(record.agreementVersion)
  const sections = agreementSectionsForVersion(record.agreementVersion).map((section) => {
    const paragraphs = (section.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('')
    const bullets = section.bullets?.length ? `<ul>${section.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''
    const after = (section.after || []).map((p) => `<p>${esc(p)}</p>`).join('')
    return `<h3>${esc(section.heading)}</h3>${paragraphs}${bullets}${after}`
  }).join('')
  const rows = signatureRows(record)
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;font-weight:700;color:#1E2D3B;vertical-align:top;">${esc(k)}</td><td style="padding:4px 0;color:#4B5563;">${esc(v)}</td></tr>`)
    .join('')
  const firstName = record.fullName.split(' ')[0] || 'Doctor'
  return `<h1>Your signed NeuroChiro membership agreement</h1>
<p>Thanks, ${esc(firstName)}. Here is your signed copy. A PDF is attached for your records.</p>
<h2>Signature page</h2>
<table style="border-collapse:collapse;font-size:14px;">${rows}</table>
<hr style="border:none;border-top:1px solid #E5E7EB;margin:24px 0;">
<h2>${esc(AGREEMENT_TITLE)}</h2>
<p style="font-size:13px;color:#6B7280;">Version ${esc(record.agreementVersion)}</p>
<p>${esc(intro)}</p>
${sections}
<h2>Certificate of completion</h2>
<p>This agreement was signed electronically on neurochiro.co under the U.S. ESIGN Act and the Uniform Electronic Transactions Act (UETA).</p>
<table style="border-collapse:collapse;font-size:14px;">${certificateRows(record).map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;font-weight:700;color:#1E2D3B;vertical-align:top;">${esc(k)}</td><td style="padding:4px 0;color:#4B5563;word-break:break-all;">${esc(v)}</td></tr>`).join('')}</table>
<p>Questions? Just reply to this email.</p>
<p>Dr. Ray<br>NeuroChiro<br><a href="https://neurochiro.co">neurochiro.co</a></p>`
}

/** Helvetica in pdf-lib only knows WinAnsi characters. Swap anything else for a plain stand-in. */
function pdfSafe(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?')
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = pdfSafe(text).split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

/** Signed agreement as a PDF, attached to the signed copy email. */
export async function signedCopyPdf(record: SignedRecord): Promise<Uint8Array> {
  const intro = agreementIntroForVersion(record.agreementVersion)
  const sections = agreementSectionsForVersion(record.agreementVersion)
  const pdf = await PDFDocument.create()
  pdf.setTitle(`${AGREEMENT_TITLE} - ${pdfSafe(record.fullName)}`)
  pdf.setAuthor('NeuroChiro')
  pdf.setSubject(`Version ${record.agreementVersion}`)
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const navy = rgb(0x1e / 255, 0x2d / 255, 0x3b / 255)
  const grey = rgb(0.35, 0.38, 0.42)
  const margin = 54
  const pageWidth = 612
  const pageHeight = 792
  const width = pageWidth - margin * 2
  let page: PDFPage = pdf.addPage([pageWidth, pageHeight])
  let y = pageHeight - margin

  const footer = (p: PDFPage, n: number) => {
    p.drawText(pdfSafe(`NeuroChiro  |  neurochiro.co  |  Version ${record.agreementVersion}  |  Page ${n}`), { x: margin, y: 30, size: 8, font: regular, color: grey })
  }
  let pageNo = 1
  const ensure = (needed: number) => {
    if (y - needed < margin) {
      footer(page, pageNo)
      page = pdf.addPage([pageWidth, pageHeight])
      pageNo += 1
      y = pageHeight - margin
    }
  }
  const para = (text: string, opts: { size?: number; font?: PDFFont; indent?: number; gap?: number; color?: ReturnType<typeof rgb> } = {}) => {
    const size = opts.size || 10
    const font = opts.font || regular
    const indent = opts.indent || 0
    for (const line of wrap(text, font, size, width - indent)) {
      ensure(size + 4)
      page.drawText(line, { x: margin + indent, y: y - size, size, font, color: opts.color || navy })
      y -= size + 4
    }
    y -= opts.gap ?? 4
  }

  para(AGREEMENT_TITLE, { size: 18, font: bold, gap: 2 })
  para(`Version ${record.agreementVersion}`, { size: 9, color: grey, gap: 10 })
  para(intro)
  for (const section of sections) {
    ensure(30)
    y -= 4
    para(section.heading, { size: 11, font: bold, gap: 2 })
    for (const p of section.paragraphs || []) para(p)
    for (const b of section.bullets || []) {
      const lines = wrap(b, regular, 10, width - 14)
      lines.forEach((line, i) => {
        ensure(14)
        if (i === 0) page.drawText('-', { x: margin + 4, y: y - 10, size: 10, font: regular, color: navy })
        page.drawText(line, { x: margin + 14, y: y - 10, size: 10, font: regular, color: navy })
        y -= 14
      })
      y -= 2
    }
    for (const a of section.after || []) para(a)
  }

  ensure(260)
  y -= 10
  para('Signature page', { size: 13, font: bold, gap: 6 })
  for (const [label, value] of signatureRows(record)) {
    const lines = wrap(value, regular, 10, width - 90)
    ensure(14 * lines.length)
    page.drawText(pdfSafe(label), { x: margin, y: y - 10, size: 10, font: bold, color: navy })
    lines.forEach((line, i) => {
      page.drawText(line, { x: margin + 90, y: y - 10 - i * 14, size: 10, font: regular, color: navy })
    })
    y -= 14 * lines.length + 2
  }
  y -= 8
  ensure(70)
  page.drawText(pdfSafe(record.signedName), { x: margin, y: y - 22, size: 20, font: await pdf.embedFont(StandardFonts.TimesRomanItalic), color: navy })
  if (record.signatureImage?.startsWith('data:image/png;base64,')) {
    try {
      const png = await pdf.embedPng(record.signatureImage.slice('data:image/png;base64,'.length))
      const scale = Math.min(180 / png.width, 50 / png.height)
      page.drawImage(png, { x: margin + 260, y: y - 50, width: png.width * scale, height: png.height * scale })
    } catch {
      // A bad drawing never blocks the copy. The typed signature is the signature of record.
    }
  }
  y -= 58
  page.drawLine({ start: { x: margin, y }, end: { x: margin + width, y }, thickness: 0.5, color: grey })
  y -= 4
  para('Electronic signature. A full certificate of completion is on the last page.', { size: 8, color: grey })

  footer(page, pageNo)
  page = pdf.addPage([pageWidth, pageHeight])
  pageNo += 1
  y = pageHeight - margin
  para('Certificate of completion', { size: 16, font: bold, gap: 6 })
  para('This agreement was signed electronically on neurochiro.co under the U.S. ESIGN Act and the Uniform Electronic Transactions Act (UETA). This page is the audit record of that signature.')
  for (const [label, value] of certificateRows(record)) {
    const lines = wrap(value || ' ', regular, 9, width - 150)
    ensure(12 * Math.max(1, lines.length) + 4)
    page.drawText(pdfSafe(label), { x: margin, y: y - 9, size: 9, font: bold, color: navy })
    lines.forEach((line, i) => {
      page.drawText(line, { x: margin + 150, y: y - 9 - i * 12, size: 9, font: regular, color: navy })
    })
    y -= 12 * Math.max(1, lines.length) + 6
  }
  y -= 8
  para('This is a complete, final copy of the signed agreement. Keep it with your records.', { size: 9, color: grey })
  footer(page, pageNo)
  return pdf.save()
}
