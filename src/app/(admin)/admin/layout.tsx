import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { loadAdminActor } from '@/lib/admin-auth'
import { isAdminRole } from '@/lib/founder'
import { loadShellAlerts } from '@/lib/founder/alerts'
import { isCoordinatorPath } from '@/lib/coordinator/access'
import { getInstagramBoardAccess } from '@/lib/coordinator/server'
import { AdminShell } from './admin-shell'
import { CoordinatorShell } from './coordinator-shell'

export const dynamic = 'force-dynamic'
export const preferredRegion = 'pdx1'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await loadAdminActor().catch(() => null)
  if (!actor) redirect('/login?next=/admin')

  if (!isAdminRole(actor.role)) {
    // Coordinators get a bare shell on the Instagram board and nothing else.
    const path = (await headers()).get('x-pathname')
    const access = isCoordinatorPath(path) ? await getInstagramBoardAccess() : null
    if (access?.kind === 'coordinator') {
      return <CoordinatorShell name={access.name}>{children}</CoordinatorShell>
    }
    redirect('/login?next=/admin')
  }

  const alerts = await loadShellAlerts().catch(() => [])
  const role = actor.role
  const name = actor.name || actor.user.email || 'Admin'

  return (
    <AdminShell role={role} name={name} alerts={alerts}>
      {children}
    </AdminShell>
  )
}
