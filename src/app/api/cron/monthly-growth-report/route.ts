import { wrapEmail } from '@/lib/email-template';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseSecretKey } from '@/lib/supabase-secret';
import { SUPABASE_URL } from '@/lib/supabase-env';
import { Resend } from 'resend';
import { funnelFor, monthClicks, monthViews, type ContactRow, type EventRow, type PipelineRow } from '@/lib/growth-report/counts';
import { growthReportBody, growthReportSubject } from '@/lib/growth-report/html';
import { previousEasternMonth } from '@/lib/growth-report/month';

export const maxDuration = 300;

const getSupabase = () => createClient(
  SUPABASE_URL,
  getSupabaseSecretKey(),
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const getResend = () => new Resend(process.env.RESEND_API_KEY || '');

async function fetchAll<T>(query: () => any): Promise<T[]> {
  const page = 1000
  const rows: T[] = []
  for (let from = 0; ; from += page) {
    const { data, error } = await query().range(from, from + page - 1)
    if (error) throw new Error(error.message)
    rows.push(...((data || []) as T[]))
    if (!data || data.length < page) break
  }
  return rows
}

/**
 * MONTHLY PRACTICE GROWTH REPORT
 * Runs on the 1st of every month at 8 AM EST.
 * Sends every Pro doctor a personalized report showing their profile performance.
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = getSupabase();
    const resend = getResend();
    const month = previousEasternMonth(new Date())

    const { data: doctors } = await supabase
      .from('doctors')
      .select('id, user_id, first_name, last_name, slug, clinic_name, city, state, profile_views, membership_tier, verification_status')
      .not('user_id', 'is', null)
      .eq('membership_tier', 'pro')
      .neq('verification_status', 'hidden');

    if (!doctors || doctors.length === 0) {
      return NextResponse.json({ success: true, message: 'No Pro doctors to report to', sent: 0 });
    }

    const userIds = doctors.map(d => d.user_id).filter(Boolean);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email')
      .in('id', userIds);

    const emailMap = new Map((profiles || []).map(p => [p.id, p.email]));

    const events = await fetchAll<EventRow>(() => supabase
      .from('analytics_events')
      .select('doctor_id, event_type, created_at')
      .gte('created_at', month.start.toISOString())
      .lt('created_at', month.end.toISOString()))

    const contacts = await fetchAll<ContactRow & { doctor_id: string }>(() => supabase
      .from('contact_requests')
      .select('id, doctor_id, created_at, status, admin_note, contact_outcome, outcome_detail'))

    const pipeline = await fetchAll<PipelineRow & { doctor_id: string }>(() => supabase
      .from('doctor_request_pipeline')
      .select('doctor_id, source_id, stage')
      .eq('source', 'contact_request'))

    let reported: { doctor_id: string; reported_at: string }[] = []
    try {
      reported = await fetchAll<{ doctor_id: string; reported_at: string }>(() => supabase
        .from('doctor_reported_referrals')
        .select('doctor_id, reported_at'))
    } catch (err) {
      console.error('[GROWTH REPORT] doctor-reported referrals unavailable:', err)
    }

    const contactsByDoctor = new Map<string, ContactRow[]>()
    for (const row of contacts) {
      const list = contactsByDoctor.get(row.doctor_id) || []
      list.push(row)
      contactsByDoctor.set(row.doctor_id, list)
    }
    const pipelineByDoctor = new Map<string, PipelineRow[]>()
    for (const row of pipeline) {
      const list = pipelineByDoctor.get(row.doctor_id) || []
      list.push(row)
      pipelineByDoctor.set(row.doctor_id, list)
    }

    const cityMap = new Map<string, any[]>();
    for (const doc of doctors) {
      const key = `${doc.city}-${doc.state}`.toLowerCase();
      if (!cityMap.has(key)) cityMap.set(key, []);
      cityMap.get(key)!.push(doc);
    }

    const totalDoctors = doctors.length;
    let sent = 0;

    for (const doc of doctors) {
      const email = emailMap.get(doc.user_id);
      if (!email) continue;

      const rawName = doc.first_name || 'Doctor';
      const name = rawName.replace(/^Dr\.?$/i, '') || 'Doctor';
      const doctorContacts = contactsByDoctor.get(doc.id) || []
      const doctorPipeline = pipelineByDoctor.get(doc.id) || []
      const monthFunnel = funnelFor(doctorContacts, doctorPipeline, month)
      const allTimeFunnel = funnelFor(doctorContacts, doctorPipeline, null)
      const clicks = monthClicks(events, doc.id, month)
      const views = monthViews(events, doc.id, month)
      const allTimeViews = doc.profile_views || 0
      const doctorReported = reported.filter((row) => row.doctor_id === doc.id)
      const monthReported = doctorReported.filter((row) => row.reported_at >= month.start.toISOString() && row.reported_at < month.end.toISOString()).length
      const allTimeReported = doctorReported.length

      const cityKey = `${doc.city}-${doc.state}`.toLowerCase();
      const cityDocs = cityMap.get(cityKey) || [];
      const cityRank = cityDocs.sort((a, b) => (b.profile_views || 0) - (a.profile_views || 0)).findIndex(d => d.user_id === doc.user_id) + 1;
      const cityTotal = cityDocs.length;

      const body = growthReportBody({
        name,
        monthLabel: month.label,
        monthViews: views,
        allTimeViews,
        monthFunnel,
        allTimeFunnel,
        clicks,
        monthReported,
        allTimeReported,
        city: doc.city,
        state: doc.state,
        cityRank,
        cityTotal,
        totalDoctors,
        slug: doc.slug,
      })

      try {
        await resend.emails.send({
          from: 'NeuroChiro <support@neurochirodirectory.com>',
          to: email,
          subject: growthReportSubject(month.label),
          html: wrapEmail(body),
        });
        sent++;
      } catch (err) {
        console.error(`[GROWTH REPORT] Failed for ${email}:`, err);
      }
    }

    if (sent > 0) {
      await supabase.from('automation_queue').insert({
        event_type: 'monthly_growth_report',
        payload: { sent, month: month.label },
        status: 'completed',
      });
    }

    return NextResponse.json({ success: true, message: `Monthly Growth Report: ${sent} emails sent`, sent, month: month.label });
  } catch (err: any) {
    console.error('[GROWTH REPORT ERROR]', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
