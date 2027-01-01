import type { ClickCounts, RequestFunnel } from './counts.ts'
import { clickTotal } from './counts.ts'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function stat(value: string, label: string, color = '#1E2D3B'): string {
  return `<div style="flex:1;background:#F5F3EF;border-radius:12px;padding:16px;text-align:center;min-width:120px;">
    <div style="font-size:28px;font-weight:900;color:${color};line-height:1;">${escapeHtml(value)}</div>
    <div style="font-size:10px;color:#9CA3AF;text-transform:uppercase;letter-spacing:2px;margin-top:6px;">${escapeHtml(label)}</div>
  </div>`
}

function line(label: string, value: number): string {
  return `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:14px;color:#4B5563;"><span>${escapeHtml(label)}</span><strong style="color:#1E2D3B;">${value}</strong></div>`
}

export function growthReportSubject(monthLabel: string): string {
  return `Your Practice Growth Report for ${monthLabel}`
}

export function growthReportBody(input: {
  name: string
  monthLabel: string
  monthViews: number
  allTimeViews: number
  monthFunnel: RequestFunnel
  allTimeFunnel: RequestFunnel
  clicks: ClickCounts
  monthReported?: number
  allTimeReported?: number
  city?: string | null
  state?: string | null
  cityRank?: number
  cityTotal?: number
  totalDoctors: number
  slug?: string | null
}): string {
  const clicks = clickTotal(input.clicks)
  const profileUrl = input.slug ? `https://neurochiro.co/directory/${input.slug}` : 'https://neurochiro.co/doctor/dashboard'
  const cityBlock = input.city && (input.cityTotal || 0) > 1
    ? `<p style="font-size:14px;color:#4B5563;">
        You're ranked <strong style="color:#1E2D3B;">#${input.cityRank} of ${input.cityTotal}</strong> doctors in ${escapeHtml(input.city)}, ${escapeHtml(input.state || '')} by all-time profile views.
        ${input.cityRank === 1 ? 'You are the top-viewed doctor in your city.' : (input.cityRank || 99) <= 3 ? 'You are in the top 3. Keep it up.' : 'Tip: Complete your profile and add a booking link to climb higher.'}
      </p>`
    : ''

  return `
    <p>Hi Dr. ${escapeHtml(input.name)},</p>
    <p>Here's your <strong>Practice Growth Report</strong> for ${escapeHtml(input.monthLabel)}.</p>

    <div style="display:flex;gap:12px;margin:24px 0;flex-wrap:wrap;">
      ${stat(String(input.monthViews), `${input.monthLabel} profile views`)}
      ${stat(String(input.allTimeViews), 'All-time profile views')}
    </div>

    <div style="background:#F5F3EF;border-radius:12px;padding:16px;margin-bottom:20px;">
      <div style="font-size:10px;font-weight:700;color:#D66829;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px;">Patient requests in ${escapeHtml(input.monthLabel)}</div>
      ${line('Requests', input.monthFunnel.requests)}
      ${line('Contacted', input.monthFunnel.contacted)}
      ${line('Booked', input.monthFunnel.booked)}
      ${line('Started care', input.monthFunnel.startedCare)}
    </div>

    <div style="background:#F5F3EF;border-radius:12px;padding:16px;margin-bottom:20px;">
      <div style="font-size:10px;font-weight:700;color:#D66829;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px;">Patient requests, all time</div>
      ${line('Requests', input.allTimeFunnel.requests)}
      ${line('Contacted', input.allTimeFunnel.contacted)}
      ${line('Booked', input.allTimeFunnel.booked)}
      ${line('Started care', input.allTimeFunnel.startedCare)}
    </div>

    <div style="background:#F5F3EF;border-radius:12px;padding:16px;margin-bottom:20px;">
      <div style="font-size:10px;font-weight:700;color:#D66829;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px;">Patients you told us found you through NeuroChiro</div>
      ${line(`Reported in ${input.monthLabel}`, input.monthReported || 0)}
      ${line('Reported, all time', input.allTimeReported || 0)}
      <p style="font-size:13px;color:#4B5563;margin:8px 0 0;">If a patient found you through NeuroChiro and contacted your office directly, <a href="https://neurochiro.co/doctor#report-referral" style="color:#D66829;">tell us on your dashboard</a>.</p>
    </div>

    <div style="background:#F5F3EF;border-radius:12px;padding:16px;margin-bottom:20px;">
      <div style="font-size:10px;font-weight:700;color:#D66829;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px;">Profile clicks in ${escapeHtml(input.monthLabel)}</div>
      ${line('Phone taps', input.clicks.phone)}
      ${line('Website clicks', input.clicks.website)}
      ${line('Booking clicks', input.clicks.booking)}
      ${line('Contact clicks', input.clicks.contact)}
      ${clicks === 0 ? '<p style="font-size:13px;color:#6B7280;margin:8px 0 0;">No profile clicks were recorded this month. Patient requests above are counted separately.</p>' : ''}
    </div>

    ${cityBlock}

    <div style="background:#1E2D3B;border-radius:12px;padding:20px;margin:20px 0;color:white;">
      <div style="font-size:10px;font-weight:700;color:#D66829;text-transform:uppercase;letter-spacing:2px;margin-bottom:8px;">NeuroChiro Network</div>
      <div style="display:flex;justify-content:space-between;font-size:14px;">
        <span style="color:rgba(255,255,255,0.6);">Total doctors</span>
        <strong>${input.totalDoctors}</strong>
      </div>
    </div>

    <div style="background:#FFF7ED;border-left:4px solid #D66829;border-radius:0 12px 12px 0;padding:16px;margin:20px 0;">
      <div style="font-size:10px;font-weight:700;color:#D66829;text-transform:uppercase;letter-spacing:2px;margin-bottom:6px;">Growth Tip</div>
      <p style="font-size:13px;color:#92400E;margin:0;line-height:1.6;">
        ${!input.slug ? 'Complete your profile to start showing up in patient searches.' :
          input.monthFunnel.requests === 0 && clicks === 0 ? 'Add a booking link to your profile. Profiles with booking links get more patient requests.' :
          input.clicks.phone === 0 ? 'Make sure your phone number is visible on your profile. Patients prefer to call.' :
          'Share your NeuroChiro profile on social media. Doctors who share their profile get more views.'}
      </p>
    </div>

    <p style="font-size:14px;color:#4B5563;">
      Want to boost your visibility? <strong style="color:#1E2D3B;">Book a NeuroChiro Spotlight interview.</strong>
      We'll feature you to our audience and promote your profile across all channels.
    </p>
    <p style="margin-top:16px;">
      <a href="https://calendly.com/drray-neurochirodirectory/neurochiro-spotlight-interview" style="display:inline-block;background:#D66829;color:white;padding:14px 28px;border-radius:12px;font-weight:900;text-decoration:none;font-size:14px;">Book Your Spotlight Interview</a>
    </p>
    <p style="margin-top:24px;font-size:13px;color:#9CA3AF;">
      <a href="${profileUrl}" style="color:#D66829;">View your profile</a>
    </p>
    <p style="margin-top:20px;"><strong>Dr. Raymond Nichols</strong><br>Founder, NeuroChiro</p>
  `
}
