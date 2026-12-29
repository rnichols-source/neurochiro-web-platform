import { monthlyDoctorEmailHtml } from '@/lib/partners/monthly-email'
import { PREVIEW_EMAIL } from '@/lib/partners/preview-data'

export default function PreviewEmailPage() {
  const html = monthlyDoctorEmailHtml(PREVIEW_EMAIL)
  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-heading text-3xl font-black">Monthly email preview</h1>
        <p className="mt-1 text-sm text-gray-600">Example copy only. Member sends stay locked.</p>
      </header>
      <iframe title="Monthly doctor email preview" className="h-[900px] w-full rounded-2xl border bg-white" srcDoc={html} />
    </div>
  )
}
