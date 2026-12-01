import { PERMISSION_LABELS, TEAM_PERMISSIONS, type TeamPermissions } from '@/lib/team/permissions'

export default function MyAccess({ permissions }: { permissions: TeamPermissions }) {
  const on = TEAM_PERMISSIONS.filter((key) => permissions[key])
  return (
    <section className="rounded-2xl border border-portal-border bg-white p-4 space-y-3">
      {on.length === 0 ? (
        <p className="text-sm text-portal-ink-2">Nothing is turned on for your login yet. Ask the doctor or office manager.</p>
      ) : (
        <ul className="space-y-2">
          {on.map((key) => (
            <li key={key} className="rounded-lg bg-portal-surface px-3 py-2">
              <p className="text-sm font-bold text-portal-ink">{PERMISSION_LABELS[key].label}</p>
              <p className="text-sm text-portal-ink-2">{PERMISSION_LABELS[key].help}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-portal-muted">Need more? Ask the doctor or office manager to change your access.</p>
    </section>
  )
}
