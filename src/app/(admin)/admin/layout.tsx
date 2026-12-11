import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { loadAdminActor } from '@/lib/admin-auth'
import { isAdminRole } from '@/lib/founder'
import { loadShellAlerts } from '@/lib/founder/alerts'
import { isCoordinatorPath } from '@/lib/coordinator/access'
import { getInstagramBoardAccess } from '@/lib/coordinator/server'
import { isSeminarPreviewPath } from '@/lib/seminars/admin-preview'
import { doctorJoinCtaLabel, doctorJoinMenuLabel } from '@/lib/applications/flag'
import { isShopifyConfigured } from '@/lib/shopify'
import Navbar from '@/components/layout/Navbar'
import { ShopifyCartProvider } from '@/components/store/ShopifyCartProvider'
import { AdminShell } from './admin-shell'
import { CoordinatorShell } from './coordinator-shell'

export const dynamic = 'force-dynamic'
export const preferredRegion = 'pdx1'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await loadAdminActor().catch(() => null)
  if (!actor) redirect('/login?next=/admin')

  const path = (await headers()).get('x-pathname')

  if (!isAdminRole(actor.role)) {
    // Coordinators get a bare shell on the Instagram board and nothing else.
    const access = isCoordinatorPath(path) ? await getInstagramBoardAccess() : null
    if (access?.kind === 'coordinator') {
      return <CoordinatorShell name={access.name}>{children}</CoordinatorShell>
    }
    redirect('/login?next=/admin')
  }

  // Draft preview uses the public event page chrome, still behind the admin check above.
  if (isSeminarPreviewPath(path)) {
    return (
      <ShopifyCartProvider configured={isShopifyConfigured()}>
        <Navbar joinCtaLabel={doctorJoinCtaLabel()} joinMenuLabel={doctorJoinMenuLabel()} />
        <div className="min-h-dvh">{children}</div>
      </ShopifyCartProvider>
    )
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
