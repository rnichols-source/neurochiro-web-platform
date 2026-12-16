import Link from 'next/link';
import { Suspense } from 'react';
import PageHeader from '@/components/portal/PageHeader';
import StatList from '@/components/portal/StatList';
import LineChart from '@/components/portal/LineChart';
import { getPortalContext } from '@/lib/portal/context';
import { membershipHeadline } from '@/lib/membership-levels';
import { greeting, firstName } from '@/lib/portal/greeting';
import { getDoctorTimezone } from '@/lib/doctor-timezone';
import { getDoctorPortalStats } from '@/lib/portal/stats-load';
import { portalTimer } from '@/lib/portal/timing';
import { displayCount, monthlyViewsDisplay, PATIENT_REQUESTS_HINT } from '@/lib/portal/stats';
import { getFeature } from '@/lib/portal/features';
import { redirect } from 'next/navigation';
import SetupChecklist from '../dashboard/setup-checklist';
import { ProfileCompleteness } from '@/components/doctor/ProfileCompleteness';
import AttentionList from '../dashboard/attention-list';
import { MemberInviteCard } from '@/components/portal/MemberReferralInvite';
import { loadMemberInvite } from '@/lib/member-referrals/invite';
import { ReferButton } from '@/components/portal/ReferralProvider';
import { getAttention, getSetupFields, getSpotlight, getViewSeries } from '../dashboard/home-data';
import StatusPill from '@/components/portal/StatusPill';

export const dynamic = 'force-dynamic'

function Card({ children }: { children: React.ReactNode }) {
  return <section className="bg-white border border-portal-border rounded-xl p-4">{children}</section>;
}

async function DashboardBody() {
  const ctx = await getPortalContext();
  if (!ctx?.doctor) redirect('/login');
  const doctor = ctx.doctor;
  const timeZone = getDoctorTimezone(doctor.state, doctor.country, 'America/New_York') || 'America/New_York';
  const hello = `${greeting(new Date(), timeZone)}, Dr. ${firstName(ctx.fullName)}`;
  const profilePath = doctor.slug ? `/directory/${doctor.slug}` : '/doctor/profile';
  const done = portalTimer('dashboard');
  const [stats, fields, attention, points, spotlight, invite] = await Promise.all([
    getDoctorPortalStats({
      doctorId: doctor.id,
      userId: ctx.userId,
      range: 'month',
      city: doctor.city,
      profileViews: doctor.profile_views,
      timeZone,
    }),
    getSetupFields(doctor.id),
    getAttention(doctor.id, ctx.unreadMessages),
    getViewSeries(doctor.id),
    getSpotlight(doctor.id),
    loadMemberInvite(doctor.id),
  ]);
  done();
  const monthViews = monthlyViewsDisplay({
    viewsInRange: stats.viewsInRange,
    viewsTrackedSince: stats.viewsTrackedSince,
    profileViews: stats.profileViews,
    timeZone,
  });
  const requestCount = displayCount(stats.patientRequests ? stats.patientRequests.total : null, PATIENT_REQUESTS_HINT);
  const sentCount = displayCount(stats.referralsSent, 'Referrals sent: patients you sent to another doctor this month.');
  const receivedCount = displayCount(stats.referralsReceived, 'Referrals received: patients other doctors sent you this month.');
  const lives = getFeature('lives');
  const showLives = lives && lives.state !== 'hidden' && lives.state !== 'coming_soon';
  const plan = membershipHeadline({
    isFounder: ctx.membership.isFounder,
    priceLabel: ctx.membership.priceLabel || (ctx.membership.source === 'comped' ? 'Included' : null),
    accessTier: ctx.membership.tier,
    plan: ctx.doctor?.membership_plan,
  });

  return (
    <div className="space-y-6" data-patient-requests={stats.patientRequests?.total ?? ''}>
      <PageHeader
        title="This month"
        description={hello}
        action={<ReferButton />}
      />
      <p className="text-sm text-portal-ink-2 -mt-4">
        {doctor.clinic_name || 'Your practice'}
        {doctor.slug ? (
          <>
            {' · '}
            <Link href={profilePath} target="_blank" className="text-portal-accent font-bold">View my public profile</Link>
          </>
        ) : null}
      </p>
      <ProfileCompleteness doctorId={doctor.id} />
      <SetupChecklist fields={fields} profileUrl={doctor.slug ? `https://neurochiro.co/directory/${doctor.slug}` : 'https://neurochiro.co'} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <AttentionList items={attention} />
          <Card>
            <h2 className="text-lg font-bold text-portal-ink">Profile views</h2>
            <p className="text-sm text-portal-muted mb-2">All time: {stats.profileViews.toLocaleString()}</p>
            <LineChart points={points} />
          </Card>
        </div>
        <div className="space-y-4">
          <StatList
            title="This month"
            rows={[
              { label: 'Profile views', value: monthViews.value, hint: monthViews.hint },
              { label: 'Patient requests', value: requestCount.value, hint: requestCount.hint },
              { label: 'Referrals sent', value: sentCount.value, hint: sentCount.hint },
              { label: 'Referrals received', value: receivedCount.value, hint: receivedCount.hint },
            ]}
          />
          <Card>
            <h2 className="text-lg font-bold text-portal-ink">Your membership</h2>
            <p className="text-sm text-portal-ink-2 mt-1">Your plan: {plan}</p>
            <ul className="mt-3 space-y-2 text-sm text-portal-ink-2">
              <li>Network profile, so patients can find you on neurochiro.co.</li>
              {showLives ? <li>The Weekly Adjustment. Thursday at 8 PM ET.</li> : null}
              <li className="flex flex-wrap items-center gap-2">Spotlight interview <StatusPill tone="info" label={spotlight.spotlight} /></li>
              <li className="flex flex-wrap items-center gap-2">Content rotation <StatusPill tone="info" label={spotlight.content} /></li>
            </ul>
            <Link href="/doctor/billing" className="mt-3 min-h-11 inline-flex items-center text-sm font-bold text-portal-accent">Plan and billing</Link>
          </Card>
          {invite ? (
            <MemberInviteCard
              url={invite.url}
              message={invite.message}
              explanation={invite.explanation}
              countLabel={invite.countLabel}
            />
          ) : null}
        </div>
      </div>
      {stats.market ? (
        <Card>
          <h2 className="text-lg font-bold text-portal-ink">Your market</h2>
          <p className="text-sm text-portal-ink-2 mt-1">Rank {stats.market.rank} of {stats.market.total} verified doctors in {doctor.city}. Average profile views: {stats.market.avgViews}.</p>
        </Card>
      ) : null}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-40 bg-white border border-portal-border rounded-xl animate-pulse" />}>
      <DashboardBody />
    </Suspense>
  );
}
