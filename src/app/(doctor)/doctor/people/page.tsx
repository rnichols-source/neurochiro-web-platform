import Link from 'next/link'
import { redirect } from 'next/navigation'
import { DoctorBand } from '@/components/doctor/chrome'
import { PeopleDesk } from '@/components/doctor/people-desk'
import { getPortalContext } from '@/lib/portal/context'
import { loadPeople } from '@/lib/doctor/portal-data'
import { loadDoctorPlanChoices, loadFollowThrough } from '@/lib/doctor/follow-data'
import { libraryPlans, remedyGuide } from '@/lib/community/library-content'
import { remedyChoices } from '@/lib/community/library-model'
import { defaultTimesPerWeek } from '@/lib/doctor/follow-through'
import { getDoctorTimezone } from '@/lib/doctor-timezone'
import { practiceAccessForUser, staffMaySendHomePlan } from '@/lib/doctor/practice-access'

export const dynamic = 'force-dynamic'

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ open?: string; send?: string }> }) {
  const params = await searchParams
  const openId = /^[0-9a-f-]{36}$/i.test(params.open || '') ? String(params.open) : ''
  const plansOpen = params.send === '1'
  const ctx = await getPortalContext()
  if (!ctx) redirect('/login')
  const practice = ctx.doctor?.id
    ? { doctorId: ctx.doctor.id, state: ctx.doctor.state, country: ctx.doctor.country, staff: false }
    : await practiceAccessForUser(ctx.userId)
  if (!practice?.doctorId) {
    return (
      <div>
        <DoctorBand place="people" title="People" subtitle="People who ask to see you show up here." />
        <p className="mt-4 text-[15px] text-[#5b6773]">A doctor profile is required before people can land here.</p>
      </div>
    )
  }
  const timeZone = getDoctorTimezone(practice.state, practice.country, 'America/New_York') || 'America/New_York'
  const [data, choices, follow] = await Promise.all([
    loadPeople(practice.doctorId, timeZone),
    loadDoctorPlanChoices(practice.doctorId),
    loadFollowThrough(practice.doctorId, new Date(), timeZone),
  ])
  const plans = libraryPlans().map((plan) => ({
    slug: plan.slug,
    name: plan.name,
    timesPerWeek: defaultTimesPerWeek(plan.phases[0]?.frequency),
  }))
  const remedies = remedyChoices(remedyGuide())
  const nowIso = new Date().toISOString()
  return (
    <div>
      <DoctorBand place="people" title="People" subtitle={practice.staff ? 'Open a name, call or text them, then move the stage.' : 'Open a name, call them, then move the stage. Send a home plan in one tap.'} />
      {!practice.staff ? (
        // TODO(GB-51): show this to staff who hold the patient_import permission.
        <Link href="/doctor/patient-import" className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-[#2C6BB4] bg-white px-4 text-[14px] font-bold text-[#1F4F8C]">Import your patients from a spreadsheet</Link>
      ) : null}
      <PeopleDesk people={data.people} ready={data.ready} timeZone={timeZone} plans={plans} customSets={choices.customSets} remedies={remedies} followRows={follow.rows} nowIso={nowIso} canSendPlans={staffMaySendHomePlan(practice.staff)} openId={openId} plansOpen={plansOpen} />
    </div>
  )
}
