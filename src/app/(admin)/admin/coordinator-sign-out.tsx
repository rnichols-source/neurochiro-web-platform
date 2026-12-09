'use client'

import { useRouter } from 'next/navigation'
import { logoutAdmin } from './SidebarActions'

export function CoordinatorSignOut() {
  const router = useRouter()
  return (
    <button
      type="button"
      className="min-h-11 rounded-full border border-black/10 px-4 font-bold text-[#15202B]"
      onClick={() => {
        void logoutAdmin().finally(() => router.replace('/login'))
      }}
    >
      Sign out
    </button>
  )
}
