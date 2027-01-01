'use server'

import { checkAdminAuth } from '@/lib/admin-auth'
import { lookupAreaDemand } from '@/lib/lead-tracker/load'

export async function lookupLeadDemand(query: string) {
  try {
    await checkAdminAuth()
  } catch {
    return { error: 'Admin login required.' }
  }
  return lookupAreaDemand(query)
}
