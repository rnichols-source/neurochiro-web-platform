/**
 * Team logins: what each person on a practice's team may open.
 *
 * Pure module. No server imports, so it runs in tests and in the browser.
 * The server checks (src/lib/team/access.ts) and the database policies
 * (public.team_can) read the same keys.
 */

export const TEAM_PERMISSIONS = [
  'patients',
  'home_plans',
  'patient_import',
  'scorecard',
  'pl',
  'profile',
  'referrals',
  'billing',
  'team',
] as const

export type TeamPermission = (typeof TEAM_PERMISSIONS)[number]
export type TeamPermissions = Record<TeamPermission, boolean>

export const TEAM_PRESETS = ['office_manager', 'front_desk', 'associate', 'custom'] as const
export type TeamPreset = (typeof TEAM_PRESETS)[number]

/** Only the doctor who owns the account can hand these out. */
export const OWNER_ONLY_GRANTS: readonly TeamPermission[] = ['billing', 'team']

/** Areas that open on a team login today. The rest are saved now and open in a later update. */
export const LIVE_FOR_TEAM: readonly TeamPermission[] = ['patients', 'home_plans', 'scorecard', 'pl', 'team']

export const PERMISSION_LABELS: Record<TeamPermission, { label: string; help: string }> = {
  patients: { label: 'Patients and requests', help: 'See new patient requests, call or text them, and move the stage.' },
  home_plans: { label: 'Send home plans', help: 'Send a home care plan to a patient.' },
  patient_import: { label: 'Upload patient lists', help: 'Send NeuroChiro a patient list (CSV) to set up patient accounts.' },
  scorecard: { label: 'Daily scorecard', help: 'Enter and view the office numbers.' },
  pl: { label: 'Money numbers (P&L)', help: 'See the P&L comparison on the scorecard.' },
  profile: { label: 'Edit practice profile', help: 'Change the public profile patients see.' },
  referrals: { label: 'Referrals and network', help: 'Refer patients to other doctors and answer referrals.' },
  billing: { label: 'Billing', help: 'See and change the NeuroChiro membership and card.' },
  team: { label: 'Manage the team', help: 'Invite people, change what they can open, and remove them.' },
}

export const PRESET_LABELS: Record<TeamPreset, { label: string; help: string }> = {
  office_manager: { label: 'Office manager', help: 'Runs the office day to day. Can invite and remove front desk and associates.' },
  front_desk: { label: 'Front desk', help: 'Answers new patient requests and enters the daily numbers.' },
  associate: { label: 'Associate doctor', help: 'Works with patients, sends home plans, and handles referrals.' },
  custom: { label: 'Custom', help: 'You pick each area.' },
}

function all(value: boolean): TeamPermissions {
  return Object.fromEntries(TEAM_PERMISSIONS.map((key) => [key, value])) as TeamPermissions
}

export const NO_PERMISSIONS: TeamPermissions = Object.freeze(all(false)) as TeamPermissions
export const OWNER_PERMISSIONS: TeamPermissions = Object.freeze(all(true)) as TeamPermissions

export const PRESET_PERMISSIONS: Record<Exclude<TeamPreset, 'custom'>, TeamPermissions> = {
  office_manager: {
    patients: true,
    home_plans: false,
    patient_import: true,
    scorecard: true,
    pl: false,
    profile: true,
    referrals: true,
    billing: false,
    team: true,
  },
  front_desk: {
    patients: true,
    home_plans: false,
    patient_import: false,
    scorecard: true,
    pl: false,
    profile: false,
    referrals: false,
    billing: false,
    team: false,
  },
  associate: {
    patients: true,
    home_plans: true,
    patient_import: false,
    scorecard: true,
    pl: false,
    profile: false,
    referrals: true,
    billing: false,
    team: false,
  },
}

export function isTeamPreset(value: unknown): value is TeamPreset {
  return typeof value === 'string' && (TEAM_PRESETS as readonly string[]).includes(value)
}

export function presetPermissions(preset: TeamPreset): TeamPermissions {
  if (preset === 'custom') return { ...NO_PERMISSIONS }
  return { ...PRESET_PERMISSIONS[preset] }
}

/** Unknown keys are dropped. Anything that is not exactly true is false. */
export function cleanPermissions(input: unknown): TeamPermissions {
  const source = input && typeof input === 'object' ? input as Record<string, unknown> : {}
  const out = { ...NO_PERMISSIONS }
  for (const key of TEAM_PERMISSIONS) out[key] = source[key] === true
  // Sending a home plan only makes sense for someone who can open patients.
  if (!out.patients) out.home_plans = false
  // The P&L lives on the scorecard.
  if (!out.scorecard) out.pl = false
  return out
}

/** The preset whose areas match exactly, or custom. */
export function matchPreset(perms: TeamPermissions): TeamPreset {
  for (const preset of ['office_manager', 'front_desk', 'associate'] as const) {
    const expected = PRESET_PERMISSIONS[preset]
    if (TEAM_PERMISSIONS.every((key) => expected[key] === perms[key])) return preset
  }
  return 'custom'
}

export type TeamActor = {
  isOwner: boolean
  memberId: string | null
  permissions: TeamPermissions
}

export type TeamTarget = {
  id: string
  permissions: TeamPermissions
}

/** May this person manage the team at all? */
export function canManageTeam(actor: TeamActor): boolean {
  return actor.isOwner || actor.permissions.team === true
}

/**
 * May the actor change or remove this teammate?
 * A manager who is not the doctor cannot touch themself, another manager,
 * or anyone the doctor gave billing.
 */
export function canEditMember(actor: TeamActor, target: TeamTarget): string | null {
  if (!canManageTeam(actor)) return 'Only the doctor or an office manager can change the team.'
  if (actor.isOwner) return null
  if (actor.memberId && actor.memberId === target.id) return 'Ask the doctor to change your own access.'
  if (target.permissions.team || target.permissions.billing) return 'Only the doctor can change this person.'
  return null
}

/** May the actor give out these areas? Returns an error message, or null when it is fine. */
export function canGrant(actor: TeamActor, next: TeamPermissions): string | null {
  if (!canManageTeam(actor)) return 'Only the doctor or an office manager can change the team.'
  if (actor.isOwner) return null
  for (const key of OWNER_ONLY_GRANTS) {
    if (next[key]) return `Only the doctor can give "${PERMISSION_LABELS[key].label}".`
  }
  for (const key of TEAM_PERMISSIONS) {
    if (next[key] && !actor.permissions[key]) return `You can only give areas you have yourself. "${PERMISSION_LABELS[key].label}" is not on your login.`
  }
  return null
}

/** Where a team login lands after signing in. */
export function teamHomePath(perms: TeamPermissions): string {
  if (perms.patients) return '/doctor/people'
  if (perms.scorecard) return '/doctor/kpi'
  if (perms.team) return '/doctor/team'
  return '/doctor/team/no-access'
}

/** Doctor portal paths a team login may open, by area. */
const PATH_AREAS: { prefix: string; permission: TeamPermission | null }[] = [
  { prefix: '/doctor/people', permission: 'patients' },
  { prefix: '/doctor/kpi', permission: 'scorecard' },
  { prefix: '/doctor/team', permission: null },
]

/**
 * May a team login open this doctor portal path?
 * /doctor/team is open to every teammate: it shows the team to managers and a
 * short "what you can open" note to everyone else.
 */
export function teamMayOpenPath(path: string, perms: TeamPermissions): boolean {
  for (const area of PATH_AREAS) {
    if (path === area.prefix || path.startsWith(`${area.prefix}/`)) {
      return area.permission === null || perms[area.permission] === true
    }
  }
  return false
}

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const cleaned = input.trim().toLowerCase()
  if (cleaned.length > 254) return null
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return null
  return cleaned
}

export function cleanName(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const cleaned = input.replace(/\s+/g, ' ').trim()
  if (!cleaned) return null
  return cleaned.slice(0, 80)
}

export const INVITE_DAYS = 7

export function inviteExpiry(now: Date): Date {
  return new Date(now.getTime() + INVITE_DAYS * 24 * 60 * 60 * 1000)
}

export function inviteIsOpen(row: { status: string; invite_expires_at: string | null }, now: Date): boolean {
  if (row.status !== 'invited') return false
  if (!row.invite_expires_at) return false
  const expires = Date.parse(row.invite_expires_at)
  return Number.isFinite(expires) && expires > now.getTime()
}

export const MIN_PASSWORD = 10

export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`
  if (password.length > 200) return 'That password is too long.'
  return null
}
