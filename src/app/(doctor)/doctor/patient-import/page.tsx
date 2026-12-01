import Link from 'next/link'
import { redirect } from 'next/navigation'
import { DoctorBand } from '@/components/doctor/chrome'
import { AGREEMENT_SUMMARY, AGREEMENT_VERSION, resolveAgreementBlocks } from '@/lib/patient-import/agreement'
import { neurochiroPostalAddress, signingReady } from '@/lib/patient-import/config'
import { agreementIsCurrent, formatEt, loadCurrentAgreement, loadImportLists, loadImportViewer } from '@/lib/patient-import/server'
import { AgreementText } from './agreement-text'
import { SignForm } from './sign-form'
import { ImportDesk } from './import-desk'

export const dynamic = 'force-dynamic'

export default async function PatientImportPage() {
  const viewer = await loadImportViewer()
  if (!viewer) redirect('/login?next=/doctor/patient-import')
  const band = <DoctorBand place="people" title="Import your patients" subtitle="Invite your patients to NeuroChiro from a spreadsheet. They decide whether to join." />
  if (!viewer.canImport) {
    return (
      <div>
        {band}
        <p className="mt-5 text-[15px] text-[#5b6773]">Only the practice owner can sign the patient data agreement and import patients. Ask the doctor who owns this listing.</p>
      </div>
    )
  }
  const ready = signingReady()
  const current = await loadCurrentAgreement(viewer.doctorId)
  const signed = agreementIsCurrent(current.row)
  const outdated = Boolean(current.row) && !signed
  const blocks = resolveAgreementBlocks(neurochiroPostalAddress())
  const lists = signed ? await loadImportLists(viewer.doctorId) : { records: [], batches: [] }

  return (
    <div className="pb-16">
      {band}
      <ol className="mt-5 grid gap-2 text-[14px] text-[#15202B] sm:grid-cols-3">
        <li className={`rounded-2xl border p-3 ${signed ? 'border-[#0E857A] bg-[#DCF1EE]' : 'border-[#D66829] bg-white'}`}><strong>1. Sign the agreement.</strong> One time, owner only.</li>
        <li className={`rounded-2xl border p-3 ${signed ? 'border-[#D66829] bg-white' : 'border-[#E5E9EE] bg-[#F5F3EF] text-[#5b6773]'}`}><strong>2. Upload your file.</strong> Template columns only.</li>
        <li className="rounded-2xl border border-[#E5E9EE] bg-[#F5F3EF] p-3 text-[#5b6773]"><strong>3. Patients get an invite.</strong> Nothing is set up until they accept.</li>
      </ol>

      {!ready.ready ? (
        <p className="mt-4 rounded-2xl bg-[#FCEBDF] p-4 text-[15px] text-[#8C3A12]">{ready.reason}</p>
      ) : null}
      {current.missing ? (
        <p className="mt-4 rounded-2xl bg-[#FCEBDF] p-4 text-[15px] text-[#8C3A12]">Patient import is being set up. Check back soon.</p>
      ) : null}

      {signed && current.row ? (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4">
            <p className="text-[15px] text-[#15202B]">
              Signed by <strong>{current.row.signer_name}</strong>, {current.row.signer_title}, on {formatEt(current.row.accepted_at)}.
            </p>
            <Link href={`/doctor/patient-import/agreement-pdf?id=${current.row.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-[#1E2D3B] px-4 text-[14px] font-bold text-[#1E2D3B]">Download signed PDF</Link>
          </div>
          <ImportDesk records={lists.records} batches={lists.batches} />
        </section>
      ) : (
        <section className="mt-6 grid gap-4">
          {outdated ? (
            <p className="rounded-2xl bg-[#FCEBDF] p-4 text-[15px] text-[#8C3A12]">We updated the agreement. Please read and sign the new version ({AGREEMENT_VERSION}) before your next upload. Patients you already invited are not affected.</p>
          ) : null}
          <div className="rounded-2xl bg-white p-5">
            <h2 className="text-[18px] font-extrabold text-[#15202B]">The short version</h2>
            <ul className="mt-2 grid gap-1.5 text-[15px] text-[#15202B]">
              {AGREEMENT_SUMMARY.map((line) => <li key={line} className="flex gap-2"><span aria-hidden className="text-[#0E857A]">✓</span><span>{line}</span></li>)}
            </ul>
            <Link href="/doctor/patient-import/agreement-pdf" className="mt-3 inline-flex min-h-11 items-center text-[14px] font-bold text-[#0E857A] underline">Download the full agreement (PDF)</Link>
          </div>
          <div className="max-h-[420px] overflow-y-auto rounded-2xl border border-[#E5E9EE] bg-white p-5" tabIndex={0} aria-label="Full agreement text">
            <AgreementText blocks={blocks} />
          </div>
          <SignForm disabled={!ready.ready || current.missing || !viewer.canSign} clinicName={viewer.clinicName} signerEmail={viewer.email} />
        </section>
      )}
    </div>
  )
}
