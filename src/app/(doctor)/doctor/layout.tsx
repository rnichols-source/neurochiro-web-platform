import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { loginPathWithReturn } from '@/lib/auth/safe-return-path';
import { after } from 'next/server';
import { AuthProvider } from '@/context/AuthContext';
import DoctorShell from '@/components/doctor/shell';
import ReferralProvider from '@/components/portal/ReferralProvider';
import OnboardingGate from '@/components/portal/OnboardingGate';
import { PortalProvider } from '@/components/portal/PortalProvider';
import { getPortalContext } from '@/lib/portal/context';
import { recordPortalLogin } from '@/lib/portal/login-ping';
import { firstName } from '@/lib/portal/greeting';
import { SavedItemsSeed } from '@/components/portal/saved-seed';
import { SmsPromptBanner } from '@/components/doctor/SmsPromptBanner';
import { TvPromoGate } from '@/components/doctor/TvPromoGate';
import type { ApplicationGate } from '@/lib/applications/gate';
import StaffScorecardFrame from './StaffScorecardFrame';
import '@/styles/doctor-portal.css';
import { usdMemberPriceCopy } from '@/lib/membership-levels';
import { MemberPriceProvider } from '@/components/doctor/MemberPriceProvider';
import { teamAccessForUser } from '@/lib/team/access';
import { teamHomePath, teamMayOpenPath } from '@/lib/team/permissions';

export const dynamic = 'force-dynamic'
export const preferredRegion = 'pdx1'

export default async function DoctorLayout({ children }: { children: React.ReactNode }) {
  const headerStore = await headers();
  const path = headerStore.get('x-pathname') || '';
  const search = headerStore.get('x-search') || '';
  const applying = path === '/doctor/apply' || path.startsWith('/doctor/apply/');
  const ctx = await getPortalContext();
  if (!ctx) {
    redirect(loginPathWithReturn(`${path}${search}` || '/doctor/dashboard'));
  }

  after(() => {
    void recordPortalLogin({
      userId: ctx.userId,
      name: ctx.fullName,
      city: ctx.doctor?.city ? `${ctx.doctor.city}${ctx.doctor.state ? `, ${ctx.doctor.state}` : ''}` : null,
      clinic: ctx.doctor?.clinic_name || null,
    });
  });

  const memberPrice = usdMemberPriceCopy();
  const staffOnly = !ctx.doctor && ctx.staffOffice;
  if (staffOnly) {
    // A team login. Every area is checked on the server here, on each page,
    // in each server action, and in the database policies.
    const team = await teamAccessForUser(ctx.userId);
    if (!team) redirect('/login');
    if (path && !teamMayOpenPath(path, team.permissions)) redirect(teamHomePath(team.permissions));
    return (
      <AuthProvider>
        <div className="portal doctor-portal min-h-dvh" style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}>
          <PortalProvider value={ctx}>
            <MemberPriceProvider value={memberPrice}>
              <StaffScorecardFrame clinic={team.clinicName} permissions={team.permissions}>{children}</StaffScorecardFrame>
            </MemberPriceProvider>
          </PortalProvider>
        </div>
      </AuthProvider>
    );
  }

  const callStatus = ctx.doctor?.onboarding_call_status || 'not_booked';
  const applicationGate = ctx.applicationGate;
  const needsCall = !applicationGate && !ctx.doctor?.is_founding_member && ctx.doctor?.is_approved !== true && callStatus !== 'completed';

  if (applicationGate === 'finish' && path && !applying) redirect('/doctor/apply');

  if (applying) {
    const completing = path === '/doctor/apply/complete' || path.startsWith('/doctor/apply/complete/');
    const canStay = !applicationGate || applicationGate === 'finish' || applicationGate === 'needs_action';
    if (!canStay && !completing) redirect('/doctor/dashboard');
    return (
      <AuthProvider>
        <div className="min-h-dvh overflow-x-hidden bg-neuro-cream" style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}>
          <PortalProvider value={ctx}>
            <MemberPriceProvider value={memberPrice}>
              {children}
            </MemberPriceProvider>
          </PortalProvider>
        </div>
      </AuthProvider>
    );
  }

  return (
    <AuthProvider>
      <div className="portal min-h-dvh" style={{ fontFamily: 'var(--font-montserrat), Montserrat, sans-serif' }}>
        <PortalProvider value={ctx}>
          <MemberPriceProvider value={memberPrice}>
          <SavedItemsSeed items={ctx.savedItems} />
          <ReferralProvider>
            <OnboardingGate needsCall={needsCall} callStatus={callStatus} doctorName={firstName(ctx.fullName) === 'there' ? ctx.fullName : ctx.fullName} applicationGate={applicationGate as ApplicationGate | null}>
              <DoctorShell waiting={ctx.waitingVisits}>
                {ctx.doctor?.id ? <SmsPromptBanner doctorId={ctx.doctor.id} /> : null}
                {ctx.doctor?.id ? (
                  <TvPromoGate
                    userId={ctx.userId}
                    email={ctx.email}
                    doctorId={ctx.doctor.id}
                    approved={ctx.doctor.is_approved}
                    applicationGate={ctx.applicationGate}
                    tier={ctx.membership.tier}
                    status={ctx.membership.status}
                  />
                ) : null}
                {children}
              </DoctorShell>
            </OnboardingGate>
          </ReferralProvider>
          </MemberPriceProvider>
        </PortalProvider>
      </div>
    </AuthProvider>
  );
}
