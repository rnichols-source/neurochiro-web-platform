import Link from 'next/link'
import { DoctorBand, SubTabs } from '@/components/doctor/chrome'
import { NETWORK_TABS } from '@/lib/doctor/places'

export function NetworkFrame({ active, children }: { active: string; children: React.ReactNode }) {
  const tab = NETWORK_TABS.find((item) => item.href === active) || NETWORK_TABS[0]
  return (
    <div>
      <DoctorBand
        place="network"
        title="Network"
        subtitle="Refer to other doctors, meet students, and find people who want to work near you."
        footer={<SubTabs tabs={NETWORK_TABS.map(({ href, label }) => ({ href, label }))} active={active} />}
      />
      <p className="mt-4 text-[15px] leading-snug text-[#3d4a57]">{tab.detail}</p>
      {children}
      <p className="mt-8 text-[13px] text-[#5b6773]">
        ChiroMatch and the doctor community feed are not open yet.{' '}
        <Link prefetch href="/doctor/coming-soon" className="dp-ui font-extrabold text-[#5C3473]">See what is coming</Link>
      </p>
    </div>
  )
}
