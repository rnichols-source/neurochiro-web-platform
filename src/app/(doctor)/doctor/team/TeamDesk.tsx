'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  LIVE_FOR_TEAM,
  OWNER_ONLY_GRANTS,
  PERMISSION_LABELS,
  PRESET_LABELS,
  TEAM_PERMISSIONS,
  presetPermissions,
  cleanPermissions,
  matchPreset,
  type TeamPermission,
  type TeamPermissions,
  type TeamPreset,
} from '@/lib/team/permissions'
import { inviteTeammate, removeTeammate, resendInvite, updateTeammate, type TeamView } from './actions'

type ManagerView = Extract<TeamView, { kind: 'manager' }>

const PRESET_ORDER: TeamPreset[] = ['front_desk', 'associate', 'office_manager', 'custom']

const ACTION_TEXT: Record<string, string> = {
  invited: 'invited',
  invite_resent: 'sent a new invite to',
  joined: 'joined:',
  access_changed: 'changed access for',
  removed: 'removed',
  patient_list_uploaded: 'uploaded a patient list:',
}

function whenText(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function grantBlocked(view: ManagerView, key: TeamPermission): boolean {
  if (view.isOwner) return false
  if ((OWNER_ONLY_GRANTS as readonly string[]).includes(key)) return true
  return !view.myPermissions[key]
}

function AccessPicker({
  view,
  preset,
  permissions,
  onChange,
}: {
  view: ManagerView
  preset: TeamPreset
  permissions: TeamPermissions
  onChange: (preset: TeamPreset, permissions: TeamPermissions) => void
}) {
  const group = useId()
  const presets = PRESET_ORDER.filter((item) => view.isOwner || item !== 'office_manager')
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="text-sm font-bold text-portal-ink-2">Role</legend>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {presets.map((item) => (
            <label key={item} className={`flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 ${preset === item ? 'border-portal-accent bg-portal-surface' : 'border-portal-border'}`}>
              <input
                type="radio"
                name={group}
                className="mt-1"
                checked={preset === item}
                onChange={() => onChange(item, item === 'custom' ? permissions : presetPermissions(item))}
              />
              <span>
                <span className="block text-sm font-bold text-portal-ink">{PRESET_LABELS[item].label}</span>
                <span className="block text-sm text-portal-ink-2">{PRESET_LABELS[item].help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <details className="rounded-lg border border-portal-border px-3 py-2" open={preset === 'custom'}>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-portal-ink">What they can open</summary>
        <ul className="space-y-1 pb-2">
          {TEAM_PERMISSIONS.map((key) => {
            const blocked = grantBlocked(view, key)
            const later = !(LIVE_FOR_TEAM as readonly string[]).includes(key)
            return (
              <li key={key}>
                <label className={`flex min-h-11 items-start gap-2 py-1 ${blocked ? 'opacity-50' : ''}`}>
                  <input
                    type="checkbox"
                    className="mt-1"
                    disabled={blocked}
                    checked={permissions[key]}
                    onChange={(event) => {
                      const next = cleanPermissions({ ...permissions, [key]: event.target.checked })
                      onChange(matchPreset(next), next)
                    }}
                  />
                  <span>
                    <span className="block text-sm font-bold text-portal-ink">{PERMISSION_LABELS[key].label}</span>
                    <span className="block text-sm text-portal-ink-2">
                      {PERMISSION_LABELS[key].help}
                      {blocked && (OWNER_ONLY_GRANTS as readonly string[]).includes(key) ? ' Only the doctor can give this.' : ''}
                      {later ? ' Opens on team logins in a coming update.' : ''}
                    </span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      </details>
    </div>
  )
}

function MemberCard({ view, member, onDone }: { view: ManagerView; member: ManagerView['members'][number]; onDone: (text: string, ok: boolean) => void }) {
  const [editing, setEditing] = useState(false)
  const [preset, setPreset] = useState<TeamPreset>(member.preset)
  const [permissions, setPermissions] = useState<TeamPermissions>(member.permissions)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [pending, start] = useTransition()
  const on = TEAM_PERMISSIONS.filter((key) => member.permissions[key]).map((key) => PERMISSION_LABELS[key].label)

  return (
    <li className="rounded-xl border border-portal-border bg-white p-3 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-portal-ink">{member.name || member.email}</p>
          <p className="text-sm text-portal-ink-2 break-all">{member.email}</p>
          <p className="mt-1 text-sm text-portal-ink-2">
            {PRESET_LABELS[member.preset].label}
            {' · '}
            {member.status === 'active' ? 'Has signed in' : member.inviteExpired ? 'Invite ran out' : 'Invite sent'}
          </p>
          <p className="mt-1 text-sm text-portal-muted">{on.length ? `Can open: ${on.join(', ')}` : 'Nothing turned on'}</p>
        </div>
        {member.canEdit ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded-lg border border-portal-border px-3 text-sm font-bold text-portal-ink" onClick={() => setEditing((value) => !value)}>
              {editing ? 'Close' : 'Change access'}
            </button>
            {member.status === 'invited' ? (
              <button
                type="button"
                disabled={pending}
                className="min-h-11 rounded-lg border border-portal-border px-3 text-sm font-bold text-portal-ink"
                onClick={() => start(async () => {
                  const result = await resendInvite(member.id)
                  onDone(result.ok ? result.message : result.error, result.ok)
                })}
              >
                Resend invite
              </button>
            ) : null}
          </div>
        ) : <p className="text-sm text-portal-muted">Only the doctor can change this person.</p>}
      </div>
      {editing && member.canEdit ? (
        <div className="space-y-3 border-t border-portal-border pt-3">
          <AccessPicker view={view} preset={preset} permissions={permissions} onChange={(nextPreset, nextPermissions) => { setPreset(nextPreset); setPermissions(nextPermissions) }} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              className="min-h-11 rounded-lg bg-portal-ink px-4 text-sm font-bold text-white"
              onClick={() => start(async () => {
                const result = await updateTeammate({ id: member.id, preset, permissions })
                onDone(result.ok ? result.message : result.error, result.ok)
                if (result.ok) setEditing(false)
              })}
            >
              Save access
            </button>
            {confirmRemove ? (
              <button
                type="button"
                disabled={pending}
                className="min-h-11 rounded-lg bg-portal-danger px-4 text-sm font-bold text-white"
                onClick={() => start(async () => {
                  const result = await removeTeammate(member.id)
                  onDone(result.ok ? result.message : result.error, result.ok)
                })}
              >
                Yes, remove {member.name ? member.name.split(' ')[0] : 'them'} now
              </button>
            ) : (
              <button type="button" className="min-h-11 rounded-lg px-3 text-sm font-bold text-portal-danger" onClick={() => setConfirmRemove(true)}>
                Remove from team
              </button>
            )}
          </div>
        </div>
      ) : null}
    </li>
  )
}

export default function TeamDesk({ view }: { view: ManagerView }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [preset, setPreset] = useState<TeamPreset>('front_desk')
  const [permissions, setPermissions] = useState<TeamPermissions>(presetPermissions('front_desk'))
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null)
  const [pending, start] = useTransition()

  function done(text: string, ok: boolean) {
    setNote({ text, ok })
    if (ok) router.refresh()
  }

  return (
    <div className="space-y-5" data-testid="team-desk">
      {!view.ready ? (
        <p className="rounded-lg bg-portal-danger-bg px-3 py-2 text-sm font-bold text-portal-danger">Team logins are not turned on in the database yet.</p>
      ) : null}

      <section className="rounded-2xl border border-portal-border bg-white p-4 space-y-3">
        <h2 className="font-bold text-portal-ink">Add someone</h2>
        <p className="text-sm text-portal-ink-2">They get an email to set their own password. Each person needs their own email address.</p>
        <label className="block text-sm font-bold text-portal-ink-2">
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className="mt-1 w-full min-h-11 rounded-lg border border-portal-border px-3 text-base text-portal-ink" />
        </label>
        <label className="block text-sm font-bold text-portal-ink-2">
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="off" className="mt-1 w-full min-h-11 rounded-lg border border-portal-border px-3 text-base text-portal-ink" />
        </label>
        <AccessPicker view={view} preset={preset} permissions={permissions} onChange={(nextPreset, nextPermissions) => { setPreset(nextPreset); setPermissions(nextPermissions) }} />
        <button
          type="button"
          disabled={pending}
          className="min-h-11 rounded-lg bg-portal-accent px-4 text-sm font-bold text-white"
          onClick={() => start(async () => {
            const result = await inviteTeammate({ name, email, preset, permissions })
            done(result.ok ? result.message : result.error, result.ok)
            if (result.ok) {
              setName('')
              setEmail('')
            }
          })}
        >
          {pending ? 'Sending…' : 'Send invite'}
        </button>
      </section>

      {note ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm font-bold ${note.ok ? 'bg-portal-success-bg text-portal-success' : 'bg-portal-danger-bg text-portal-danger'}`}>{note.text}</p>
      ) : null}

      <section className="space-y-3">
        <h2 className="font-bold text-portal-ink">Your team</h2>
        {view.members.length === 0 ? (
          <p className="text-sm text-portal-ink-2">No one else has a login yet. {view.isOwner ? 'Right now only you can sign in.' : ''}</p>
        ) : (
          <ul className="space-y-3">
            {view.members.map((member) => (
              <MemberCard key={`${member.id}-${member.preset}-${member.status}`} view={view} member={member} onDone={done} />
            ))}
          </ul>
        )}
        <p className="text-sm text-portal-muted">Billing and team changes stay with the doctor unless the doctor turns them on for someone. Removing a person ends their access on their next click.</p>
      </section>

      <section className="rounded-2xl border border-portal-border bg-white p-4 space-y-2">
        <h2 className="font-bold text-portal-ink">Team history</h2>
        {view.events.length === 0 ? <p className="text-sm text-portal-ink-2">Nothing yet.</p> : (
          <ul className="space-y-1">
            {view.events.map((event) => (
              <li key={event.id} className="text-sm text-portal-ink-2">
                <span className="text-portal-muted">{whenText(event.at)}</span>{' '}
                <span className="font-bold text-portal-ink">{event.actor}</span> {ACTION_TEXT[event.action] || event.action} {event.member || ''}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
