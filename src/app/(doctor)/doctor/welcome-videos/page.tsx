import { createServerSupabase } from '@/lib/supabase-server'
import { createAdminClient } from '@/lib/supabase-admin'
import PageHeader from '@/components/portal/PageHeader'
import { ONBOARDING_VIDEO_PARTS, normalizeVideoBase, videoUrlFor } from '@/lib/onboarding-videos/config'
import { loadCompletedParts, maybeSendInterviewLinks } from '@/lib/onboarding-videos/server'
import WelcomeVideos from './WelcomeVideos'

export const dynamic = 'force-dynamic'

export default async function WelcomeVideosPage() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the admin client is untyped for these tables until types are regenerated
  const admin = createAdminClient() as any
  const doctor = user ? await admin.from('doctors').select('id').eq('user_id', user.id).maybeSingle() : null
  const doctorId: string | null = doctor?.data?.id || null

  let completed: number[] = []
  if (doctorId) {
    try {
      completed = (await loadCompletedParts(admin, doctorId)).parts
      // Retry a send that failed earlier. Does nothing unless every part is done and no email went out.
      await maybeSendInterviewLinks(doctorId, completed)
    } catch (err) {
      console.error('[onboarding-videos] page load', err instanceof Error ? err.message : 'error')
    }
  }

  const base = normalizeVideoBase(process.env.ONBOARDING_VIDEO_BASE_URL)
  const parts = ONBOARDING_VIDEO_PARTS.map((item) => ({
    part: item.part,
    title: item.title,
    url: videoUrlFor(item.part, base),
  }))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Onboarding videos"
        description="Eight short videos that show you around. When you finish all of them, we email you the links to book your two interviews, and we text them too if you have text alerts on."
      />
      <WelcomeVideos parts={parts} initialCompleted={completed} canSave={Boolean(doctorId)} />
    </div>
  )
}
