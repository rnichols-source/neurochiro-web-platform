import { CoordinatorSignOut } from './coordinator-sign-out'

/** Minimal frame for coordinators: no sidebar, no alerts, no links into admin. */
export function CoordinatorShell({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F5F3EF]">
      <header className="flex items-center justify-between gap-3 border-b border-black/10 bg-white px-4 py-3">
        <div>
          <p className="text-sm font-bold text-[#D66829]">NeuroChiro</p>
          <p className="text-base font-bold text-[#15202B]">Patient matching board</p>
        </div>
        <div className="flex items-center gap-3 text-sm text-[#5b6773]">
          <span>{name}</span>
          <CoordinatorSignOut />
        </div>
      </header>
      <main className="mx-auto max-w-4xl p-4">{children}</main>
    </div>
  )
}
