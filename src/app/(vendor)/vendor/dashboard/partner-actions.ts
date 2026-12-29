'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabase } from '@/lib/supabase-server'
import { createAdminClient } from '@/lib/supabase-admin'
import { asLooseDb } from '@/lib/synapse/loose-db'
import { cleanHttpUrl } from '@/lib/partners/member-flow'

async function vendorId(): Promise<{ id: string } | { error: string }> {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sign in to open the partner portal.' }
  const { data } = await supabase.from('vendors').select('id').eq('id', user.id).maybeSingle()
  if (!data) return { error: 'No partner profile is attached to this account.' }
  return { id: user.id }
}

export async function savePartnerPage(input: {
  name: string
  website: string
  shortDescription: string
  fullDescription: string
}): Promise<{ success: true } | { error: string }> {
  const who = await vendorId()
  if ('error' in who) return who
  const name = input.name.trim().slice(0, 120)
  if (!name) return { error: 'Add the partner name.' }
  const website = cleanHttpUrl(input.website)
  const db = asLooseDb(createAdminClient())
  const write = await db.from('vendors').update({
    name,
    website_url: website,
    short_description: input.shortDescription.trim().slice(0, 280),
    full_description: input.fullDescription.trim().slice(0, 4000),
  }).eq('id', who.id)
  if (write.error) return { error: 'Could not save the partner page.' }
  revalidatePath('/vendor/dashboard')
  return { success: true }
}

export async function savePartnerAsset(input: {
  eventId: string
  assetUrl: string
  replayUrl: string
}): Promise<{ success: true } | { error: string }> {
  const who = await vendorId()
  if ('error' in who) return who
  const db = asLooseDb(createAdminClient())
  const write = await db.from('partner_events').update({
    asset_url: cleanHttpUrl(input.assetUrl),
    replay_url: cleanHttpUrl(input.replayUrl),
    updated_at: new Date().toISOString(),
  }).eq('id', input.eventId).eq('vendor_id', who.id)
  if (write.error) return { error: 'Could not save the replay link.' }
  revalidatePath('/vendor/dashboard')
  revalidatePath('/doctor/events')
  return { success: true }
}
