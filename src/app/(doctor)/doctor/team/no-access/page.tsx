import PageHeader from '@/components/portal/PageHeader'

export default function NoAccessPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Nothing to open yet" description="Your login works, but nothing is turned on for it. Ask the doctor or office manager to choose what you can open." />
    </div>
  )
}
