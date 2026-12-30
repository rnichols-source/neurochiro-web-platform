export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#F5F3EF] text-[#1E2D3B]">
      <div className="border-b border-[#ECE8E1] bg-white px-4 py-3 text-sm">
        Example screens for review. Summit Supplements and Northline Tables are made-up partners. Nothing here is a live listing. There are no live partners yet.
      </div>
      <div className="mx-auto max-w-3xl px-4 py-6">{children}</div>
    </div>
  )
}
