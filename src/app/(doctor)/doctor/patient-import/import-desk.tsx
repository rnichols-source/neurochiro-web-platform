'use client'

import { useMemo, useState, useTransition } from 'react'
import { UPLOAD_CHECKLIST } from '@/lib/patient-import/agreement'
import { ALLOWED_COLUMNS, TEMPLATE_CSV, validatePatientFile, type PatientRow, type RowProblem } from '@/lib/patient-import/csv'
import { MAX_ROWS_PER_FILE, PURGE_UNCLAIMED_DAYS } from '@/lib/patient-import/policy'
import type { BatchRow, RecordRow } from '@/lib/patient-import/server'
import { removePatientRecord, uploadPatientRows, endPracticeAgreement } from './actions'

const STATUS: Record<string, string> = {
  pending: 'Waiting to send',
  invited: 'Invited',
  activated: 'Joined',
  opted_out: 'Stopped emails',
  declined: 'Said no thanks',
  removed: 'Removed',
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function lastFour(phone: string | null): string {
  return phone ? `..${phone.slice(-4)}` : ''
}

export function ImportDesk({ records, batches }: { records: RecordRow[]; batches: BatchRow[] }) {
  const [rows, setRows] = useState<PatientRow[] | null>(null)
  const [problems, setProblems] = useState<RowProblem[]>([])
  const [duplicates, setDuplicates] = useState(0)
  const [fileHash, setFileHash] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileError, setFileError] = useState('')
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, start] = useTransition()
  const allChecked = UPLOAD_CHECKLIST.every((c) => checks[c.key])
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const r of records) c[r.status] = (c[r.status] || 0) + 1
    return c
  }, [records])
  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE_CSV)}`

  async function onFile(file: File | undefined) {
    setRows(null); setProblems([]); setFileError(''); setMessage(''); setError(''); setDuplicates(0)
    if (!file) return
    if (file.size > 2_000_000) { setFileError('That file is too big. Upload at most 500 patients per file.'); return }
    setFileName(file.name)
    // The file is read here in your browser. Only validated rows from the allowed columns are sent.
    const text = await file.text()
    const result = validatePatientFile(text)
    if (!result.ok) { setFileError(result.error); return }
    setRows(result.rows); setProblems(result.problems); setDuplicates(result.duplicates)
    setFileHash(await sha256(text))
  }

  return (
    <div className="mt-5 grid gap-5">
      <div className="grid gap-3 rounded-2xl bg-white p-5">
        <h2 className="text-[18px] font-extrabold text-[#15202B]">Upload a patient file</h2>
        <p className="text-[14px] text-[#5b6773]">
          Use a .csv with only these columns: <code className="text-[13px]">{ALLOWED_COLUMNS.join(', ')}</code>. First name, last name, and email are required. Up to {MAX_ROWS_PER_FILE} patients per file. No birth dates, health, insurance, or ID numbers. Leave out anyone under 18.
        </p>
        <a href={templateHref} download="neurochiro-patient-template.csv" className="inline-flex min-h-11 w-fit items-center text-[14px] font-bold text-[#0E857A] underline">Download the template</a>
        <input type="file" accept=".csv,text/csv" onChange={(e) => onFile(e.target.files?.[0])} className="min-h-11 text-[14px]" aria-label="Choose a CSV file" />
        {fileError ? <p className="text-[14px] font-bold text-[#B01E1E]" role="alert">{fileError}</p> : null}
        {rows ? (
          <div className="grid gap-2 rounded-xl bg-[#F5F3EF] p-3 text-[14px] text-[#15202B]">
            <p><strong>{fileName}</strong>: {rows.length} ready to invite{duplicates ? `, ${duplicates} duplicate${duplicates === 1 ? '' : 's'} skipped` : ''}{problems.length ? `, ${problems.length} row${problems.length === 1 ? '' : 's'} need fixing` : ''}.</p>
            {problems.length ? (
              <ul className="grid max-h-40 gap-0.5 overflow-y-auto text-[13px] text-[#8C3A12]">
                {problems.slice(0, 50).map((p) => <li key={p.line}>Row {p.line} {p.reason}.</li>)}
              </ul>
            ) : null}
            <p className="text-[13px] text-[#5b6773]">Rows that need fixing are left out. Fix them and upload again any time; people already on your list are skipped.</p>
          </div>
        ) : null}
        <fieldset className="grid gap-2">
          <legend className="text-[14px] font-bold text-[#15202B]">Before you upload, confirm all five:</legend>
          {UPLOAD_CHECKLIST.map((c) => (
            <label key={c.key} className="flex gap-3 text-[14px] text-[#15202B]">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={Boolean(checks[c.key])} onChange={(e) => setChecks({ ...checks, [c.key]: e.target.checked })} />
              <span>{c.label}</span>
            </label>
          ))}
        </fieldset>
        {error ? <p className="text-[14px] font-bold text-[#B01E1E]" role="alert">{error}</p> : null}
        {message ? <p className="text-[14px] font-bold text-[#0A6159]" role="status">{message}</p> : null}
        <button
          type="button"
          disabled={!rows?.length || !allChecked || pending}
          onClick={() => start(async () => {
            setError(''); setMessage('')
            const res = await uploadPatientRows({ rows: rows || [], checklist: checks, fileSha256: fileHash })
            if (!res.ok) { setError(res.error); return }
            setMessage(`Added ${res.added} patient${res.added === 1 ? '' : 's'}. ${res.skipped ? `${res.skipped} skipped (already on your list, opted out before, or needs fixing). ` : ''}Invitations go out on the next daily send.`)
            setRows(null); setChecks({})
          })}
          className="min-h-12 rounded-xl bg-[#D66829] px-5 text-[16px] font-extrabold text-white disabled:opacity-40"
        >
          {pending ? 'Importing...' : 'Import and invite'}
        </button>
      </div>

      <div className="rounded-2xl bg-white p-5">
        <h2 className="text-[18px] font-extrabold text-[#15202B]">Your invited patients</h2>
        <p className="mt-1 text-[14px] text-[#5b6773]">
          {Object.entries(counts).map(([k, v]) => `${v} ${STATUS[k] || k}`).join(' · ') || 'Nobody yet.'} Patients who do not join are deleted {PURGE_UNCLAIMED_DAYS} days after their first invite. Each gets one invite and at most two reminders.
        </p>
        {records.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead><tr className="text-left text-[13px] text-[#5b6773]"><th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Mobile</th><th className="p-2">Status</th><th className="p-2"></th></tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-t border-[#E5E9EE]">
                    <td className="p-2">{[r.first_name, r.last_name].filter(Boolean).join(' ') || 'Deleted'}</td>
                    <td className="p-2">{r.email || ''}</td>
                    <td className="p-2">{lastFour(r.mobile_phone)}</td>
                    <td className="p-2">{STATUS[r.status] || r.status}{r.invites_sent ? ` (${r.invites_sent} sent)` : ''}</td>
                    <td className="p-2 text-right">
                      {r.status === 'pending' || r.status === 'invited' ? (
                        <button type="button" className="min-h-11 text-[14px] font-bold text-[#B01E1E] underline" onClick={() => start(async () => { await removePatientRecord(r.id) })}>Remove</button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {batches.length ? (
          <p className="mt-3 text-[13px] text-[#5b6773]">Recent uploads: {batches.slice(0, 5).map((b) => `${new Date(b.created_at).toLocaleDateString('en-US')} (${b.added_count} added of ${b.row_count})`).join(', ')}.</p>
        ) : null}
      </div>

      <details className="rounded-2xl bg-white p-5 text-[14px] text-[#15202B]">
        <summary className="cursor-pointer font-bold">End this agreement</summary>
        <p className="mt-2 text-[#5b6773]">Ending stops all invitations and deletes every patient who has not joined. Patients who already joined keep their accounts.</p>
        <button type="button" className="mt-3 min-h-11 rounded-xl border border-[#B01E1E] px-4 font-bold text-[#B01E1E]" onClick={() => {
          if (!window.confirm('End the agreement and delete everyone who has not joined?')) return
          start(async () => { const res = await endPracticeAgreement(); if (!res.ok) setError(res.error) })
        }}>End agreement</button>
      </details>
    </div>
  )
}
