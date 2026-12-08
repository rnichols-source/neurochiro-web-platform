'use client'

export function PrintButton({ label = 'Print this agreement' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="min-h-11 rounded-xl border border-black/10 bg-white px-4 text-sm font-bold text-neuro-navy print:hidden"
    >
      {label}
    </button>
  )
}
