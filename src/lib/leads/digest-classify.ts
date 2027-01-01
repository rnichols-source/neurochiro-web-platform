import { isOpenFollowupOutcome } from './outcomes.ts'

export type DigestRequest = {
  id: string
  name?: string | null
  phone?: string | null
  status?: string | null
  created_at: string
  acknowledged_at?: string | null
  contact_outcome?: string | null
  outcome_detail?: string | null
  patient_checkin_response?: string | null
  doctor_id?: string | null
  doctorName?: string | null
  doctorEmail?: string | null
  doctorHasAlertPhone?: boolean
}

export type DigestBuckets = {
  neverAcknowledged: DigestRequest[]
  voicemailStalls: DigestRequest[]
  noAnswer: DigestRequest[]
  patientNotYet: DigestRequest[]
  unreachableDoctors: DigestRequest[]
}

function hoursOld(createdAt: string, now: Date): number {
  return (now.getTime() - new Date(createdAt).getTime()) / 3_600_000
}

export function classifyDigest(rows: DigestRequest[], now = new Date()): DigestBuckets {
  const buckets: DigestBuckets = {
    neverAcknowledged: [],
    voicemailStalls: [],
    noAnswer: [],
    patientNotYet: [],
    unreachableDoctors: [],
  }
  for (const row of rows) {
    if (row.status === 'spam' || row.status === 'withdrawn') continue
    const age = hoursOld(row.created_at, now)
    const noEmail = !row.doctorEmail
    const noPhone = row.doctorHasAlertPhone === false
    if ((noEmail || noPhone) && row.status === 'new') buckets.unreachableDoctors.push(row)
    if (row.patient_checkin_response === 'not_yet') buckets.patientNotYet.push(row)
    if (row.status === 'doctor_unreachable' || row.outcome_detail === 'unreachable' || row.contact_outcome === 'doctor_unreachable') {
      buckets.noAnswer.push(row)
    }
    if (row.status === 'new' && isOpenFollowupOutcome(row.contact_outcome, row.outcome_detail)) {
      buckets.voicemailStalls.push(row)
      continue
    }
    if (row.status === 'new' && !row.acknowledged_at && !row.contact_outcome && age >= 1) {
      buckets.neverAcknowledged.push(row)
    }
  }
  return buckets
}

export function digestHasWork(buckets: DigestBuckets): boolean {
  return buckets.neverAcknowledged.length
    + buckets.voicemailStalls.length
    + buckets.noAnswer.length
    + buckets.patientNotYet.length
    + buckets.unreachableDoctors.length > 0
}
