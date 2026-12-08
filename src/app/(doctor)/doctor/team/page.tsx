import { redirect } from 'next/navigation'
import PageHeader from '@/components/portal/PageHeader'
import { getPortalContext } from '@/lib/portal/context'
import { loadTeam } from './actions'
import TeamDesk from './TeamDesk'
import MyAccess from './MyAccess'

export const dynamic = 'force-dynamic'

export default async function TeamPage() {
  const ctx = await getPortalContext()
  if (!ctx) redirect('/login')
  const view = await loadTeam()
  if ('error' in view) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Team logins" description={view.error} />
      </div>
    )
  }
  if (view.kind === 'member') {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="My access" description={`What your login can open for ${view.clinicName || 'this office'}.`} />
        <MyAccess permissions={view.myPermissions} />
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Team logins"
        description="Everyone on your team gets their own login. You choose what each person can open, and you can remove anyone in one tap."
      />
      <TeamDesk view={view} />
    </div>
  )
}
