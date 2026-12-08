"use server";

import { createServerSupabase } from '@/lib/supabase-server'
import { createAdminClient } from '@/lib/supabase-admin'
import { revalidatePath } from 'next/cache'
import { stripe } from '@/lib/stripe'
import { STUDENT_CONFIG } from '@/config/students'
import { toPublicNames } from '@/lib/security/public-names'
import { logResendResult } from '@/lib/email-sender'
import { seminarsFrom } from '@/lib/seminars/emails'
import { loadDoctorSeminars, loadEnhancedSeminarAnalytics, loadRecommendedSeminars } from './load'


export async function getDoctorSeminars() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  return loadDoctorSeminars(user.id)
}

export async function getSeminarAnalytics() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // 1. Get Gross Revenue (YTD) - Real calculation from registrations
  const currentYear = new Date().getFullYear()
  const startOfYear = `${currentYear}-01-01T00:00:00Z`
  
  const { data: registrations } = await supabase
    .from('seminar_registrations')
    .select('amount_paid, seminar_id, seminar:seminars(host_id)')
    .eq('payment_status', 'paid')
    .gte('created_at', startOfYear)

  const userRegistrations = (registrations || []).filter((r: any) => r.seminar?.host_id === user.id)
  const grossRevenue = userRegistrations.reduce((sum: number, r: any) => sum + (Number(r.amount_paid) || 0), 0)

  return {
    grossRevenue,
    totalAttendees: userRegistrations.length,
  }
}

export async function updateSeminarAction(seminarId: string, formData: FormData) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const location = formData.get('location') as string
  const dates = formData.get('dates') as string
  const price = formData.get('price') as string
  const ce_hours = formData.get('ce_hours') as string
  const registration_link = formData.get('registration_link') as string

  if (registration_link && !registration_link.startsWith('https://')) {
    throw new Error("Registration link must use HTTPS")
  }

  // Whitelist editable fields — is_approved, payment_status, listing_tier NOT editable by host
  const updateData: any = {
    title,
    description,
    location,
    dates,
    registration_link,
    price: Number(price) || 0,
  };
  if (ce_hours) updateData.ce_hours = Number(ce_hours) || null;

  // Use admin client (no UPDATE policy for authenticated), scoped to host_id from session
  const adminClient = createAdminClient()
  const { data, error } = await adminClient
    .from('seminars')
    .update(updateData)
    .eq('id', seminarId)
    .eq('host_id', user.id)
    .select()

  if (error) {
    console.error("Error updating seminar:", error)
    throw new Error("Failed to update seminar")
  }

  // Trigger geocoding on update
  try {
    await supabase.from('automation_queue').insert({
      event_type: 'geocode_seminar',
      payload: { seminarId, location }
    })
  } catch (e) {
    console.warn("Geocoding update trigger failed:", e)
  }

  revalidatePath('/doctor/seminars')
  return { success: true, seminar: data }
}

export async function createSeminarAction(formData: FormData) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  // 1. Get the data from the form
  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const location = formData.get('location') as string
  const dates = formData.get('dates') as string
  const registration_link = formData.get('registration_link') as string
  const price = Number(formData.get('price')) || 0
  const max_capacity = Number(formData.get('max_capacity')) || null
  const ce_hours_input = formData.get('ce_hours') as string
  const ce_hours = ce_hours_input ? Number(ce_hours_input) : null
  const tier = formData.get('tier') as string || 'basic'

  // New Fields
  const target_audience = formData.getAll('target_audience') as string[]
  const tags_input = formData.get('tags') as string
  const tags = tags_input ? tags_input.split(',').map(t => t.trim()) : []

  // 2. Validate registration_link
  if (registration_link && !registration_link.startsWith('https://')) {
    throw new Error("Registration link must use HTTPS")
  }

  // 3. Check membership status — only paying members get auto-approved
  //    Read from doctors table via admin client (profiles.tier is untrusted while RLS is off)
  const adminClient = createAdminClient();
  const { data: doctor } = await (adminClient as any).from('doctors')
    .select('verification_status, membership_tier')
    .eq('user_id', user.id)
    .single()

  const isVerified = (doctor as any)?.verification_status === 'verified';
  void tier

  // 3. Extract city/country from simple location input
  const locParts = location.split(',').map(s => s.trim())
  const city = locParts[0] || ''
  const country = locParts[1] || ''

  // 4. Save to Database (admin client already created above for membership check)
  const insertData: Record<string, unknown> = {
    host_id: user.id,
    title,
    description,
    location,
    city,
    country,
    dates,
    registration_link,
    price,
    capacity: max_capacity,
    target_audience: target_audience.length > 0 ? target_audience : ['Doctors', 'Students'],
    tags,
    payment_status: 'pending',
    is_approved: false,
    status: 'submitted',
    registration_mode: 'external',
    host_type_at_submission: isVerified ? 'doctor' : 'external',
  };
  if (ce_hours !== null) insertData.ce_hours = ce_hours;

  const { insertFlexible } = await import('@/lib/seminars/write')
  const inserted = await insertFlexible('seminars', insertData)
  const data = inserted.data
  const error = inserted.error

  if (error || !data?.id) {
    console.error("Error creating seminar:", error)
    throw new Error("Failed to create seminar")
  }

  // 5. Trigger geocoding so it shows up on the map
  try {
    await supabase.from('automation_queue').insert({
      event_type: 'geocode_seminar',
      payload: { seminarId: data.id, location }
    })
  } catch (e) {
    console.warn("Geocoding queue trigger failed (non-critical):", e)
  }

  // 6. Send confirmation email to doctor
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('id', user.id)
      .single();

    if (profile?.email) {
      const { Resend } = await import('resend');
      const resend = new Resend(process.env.RESEND_API_KEY || '');
      const sent = await resend.emails.send({
        from: seminarsFrom(),
        to: [profile.email],
        subject: `Seminar submitted: "${title}" — under review`,
        html: `
          <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#1a2744;padding:28px;text-align:center;">
              <h1 style="color:white;font-size:22px;margin:0;">NeuroChiro Seminars</h1>
              <p style="color:#e97325;font-size:16px;font-weight:bold;margin:8px 0 0;">Submitted for review</p>
            </div>
            <div style="padding:28px;background:white;">
              <p style="font-size:15px;color:#1a2744;">Hey Dr. ${profile.full_name?.split(' ')[0] || 'there'},</p>
              <p style="color:#666;line-height:1.6;">Your seminar was submitted for review. It is not live yet.</p>
              <div style="background:#f8f9fa;border-radius:10px;padding:16px;margin:20px 0;">
                <p style="margin:0;font-weight:bold;color:#1a2744;">${title}</p>
                <p style="margin:4px 0 0;color:#666;font-size:14px;">${location} &middot; ${dates}</p>
              </div>
              <div style="text-align:center;margin:24px 0;">
                <a href="https://neurochiro.co/doctor/seminars" style="display:inline-block;background:#e97325;color:white;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold;">Manage Your Seminars</a>
              </div>
              <p style="color:#999;font-size:13px;">You'll be notified when people register.</p>
            </div>
          </div>
        `,
      });
      logResendResult('[seminars] submission confirmation to doctor.', sent);
    }
  } catch (emailErr) {
    console.error('Seminar confirmation email failed:', emailErr);
  }

  // 7. Discord notification
  try {
    const discordUrl = process.env.DISCORD_WEBHOOK_URL;
    if (discordUrl) {
      await fetch(discordUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: ` **SEMINAR SUBMITTED**\n\n**Title:** ${title}\n**Host:** Dr. ${user.email?.split('@')[0] || 'Unknown'}\n**Location:** ${location}\n**Date:** ${dates}\n**Status:** Submitted for review`,
        }),
      }).catch(() => {});
    }
  } catch {
    // Don't break flow for Discord errors
  }

  revalidatePath('/doctor/seminars')

  return {
    success: true,
    seminar: data
  }
}

export async function createSeminarCampaignAction(seminarId: string, options: { topOfFeed: boolean, studentRadar: boolean, globalPush: boolean }) {
  return { error: "Seminar promotion campaigns are coming soon. Your seminar is live in the directory." };
}

export async function getSeminarAttendees(seminarId: string) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  // Verify ownership
  const { data: seminar } = await supabase
    .from('seminars')
    .select('id')
    .eq('id', seminarId)
    .eq('host_id', user.id)
    .single()

  if (!seminar) throw new Error("Unauthorized")

  const admin = createAdminClient()
  const detailed = await admin
    .from('seminar_registrations')
    .select('id, amount_paid, created_at, profile_id, attendee_name, attendee_email')
    .eq('seminar_id', seminarId)
    .order('created_at', { ascending: false })

  const missingColumn = detailed.error && /attendee_name|attendee_email|42703|PGRST204|schema cache/i.test(detailed.error.message || '')
  const rows = missingColumn
    ? await admin
      .from('seminar_registrations')
      .select('id, amount_paid, created_at, profile_id')
      .eq('seminar_id', seminarId)
      .order('created_at', { ascending: false })
    : detailed

  if (rows.error || !rows.data) {
    console.error("Error fetching attendees:", rows.error)
    return []
  }

  const profileIds = [...new Set(rows.data.map((row) => (row as unknown as { profile_id?: string | null }).profile_id).filter(Boolean))] as string[]
  const profileRows = profileIds.length
    ? (await admin.from('profiles').select('id, full_name, avatar_url, email, role').in('id', profileIds)).data
    : []
  const names = new Map(toPublicNames((profileRows || []) as unknown as Record<string, unknown>[]).map((name) => [name.id, name]))
  const people = new Map(((profileRows || []) as unknown as { id: string; email?: string | null; role?: string | null }[]).map((person) => [person.id, person]))

  return rows.data.map((row) => {
    const record = row as unknown as { id: string; amount_paid: number | null; created_at: string; profile_id?: string | null; attendee_name?: string | null; attendee_email?: string | null }
    const name = record.profile_id ? names.get(record.profile_id) : undefined
    const person = record.profile_id ? people.get(record.profile_id) : undefined
    return {
      id: record.id,
      amount_paid: record.amount_paid,
      created_at: record.created_at,
      profile: {
        full_name: record.attendee_name || name?.full_name || null,
        avatar_url: name?.avatar_url || null,
        email: record.attendee_email || person?.email || null,
        role: person?.role || null,
      },
    }
  })
}

export async function deleteSeminarAction(seminarId: string) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  // Use admin client (no DELETE policy for authenticated), scoped to host_id from session
  const adminClient = createAdminClient()
  const { error } = await adminClient
    .from('seminars')
    .delete()
    .eq('id', seminarId)
    .eq('host_id', user.id)

  if (error) {
    console.error("Error deleting seminar:", error)
    throw new Error("Failed to delete seminar")
  }

  revalidatePath('/doctor/seminars')
  return { success: true }
}

export async function exportAttendeesToCSV(seminarId: string) {
  const attendees = await getSeminarAttendees(seminarId)
  if (attendees.length === 0) return ""

  const header = "Name,Email,Role,Paid,Date\n"
  const rows = attendees.map((a: any) => 
    `"${a.profile?.full_name}","${a.profile?.email}","${a.profile?.role}",$${a.amount_paid},"${new Date(a.created_at).toLocaleDateString()}"`
  ).join("\n")

  return header + rows
}

export async function addStudentTicketsAction(seminarId: string) {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sign in required.' }
  if (!seminarId || !/^[0-9a-f-]{36}$/i.test(seminarId)) return { error: 'Missing seminar.' }

  const admin = createAdminClient()
  const { data: seminar } = await admin
    .from('seminars')
    .select('id, host_id, price')
    .eq('id', seminarId)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!seminar) return { error: 'That seminar is not yours.' }

  const existing = await (admin as any).from('seminar_ticket_types')
    .select('id')
    .eq('seminar_id', seminarId)
    .eq('name', 'Student')
    .limit(1)
  if (existing.data && existing.data.length > 0) return { ok: true, already: true }

  const price = Number(seminar.price) || 0
  const withAudience = {
    seminar_id: seminarId,
    name: 'Student',
    price,
    capacity: STUDENT_CONFIG.seminars.defaultStudentSeats,
    is_active: true,
    audience: 'student',
  }
  let inserted = await (admin as any).from('seminar_ticket_types').insert(withAudience).select('id').maybeSingle()
  const message = inserted.error?.message || ''
  if (inserted.error && /audience|42703|schema cache/i.test(message)) {
    const { audience: _audience, ...rest } = withAudience
    inserted = await (admin as any).from('seminar_ticket_types').insert(rest).select('id').maybeSingle()
  }
  if (inserted.error) return { error: 'Could not add student tickets yet.' }
  revalidatePath('/doctor/seminars')
  return { ok: true }
}

// Alias for the page component
export async function getSeminarRegistrants(seminarId: string) {
  const attendees = await getSeminarAttendees(seminarId);
  return attendees.map((a: any) => ({
    id: a.id,
    name: a.profile?.full_name || 'Registrant',
    email: a.profile?.email || '',
    registeredAt: a.created_at,
  }))
}

// Smart seminar recommendations based on doctor's specialties and location
export async function getRecommendedSeminars() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: doctor } = await (supabase as any).from('doctors')
    .select('specialties, city, state')
    .eq('user_id', user.id)
    .single();

  return loadRecommendedSeminars(user.id, {
    city: doctor?.city,
    state: doctor?.state,
    specialties: Array.isArray(doctor?.specialties) ? doctor.specialties : [],
  });
}

// Enhanced analytics with review data
export async function getEnhancedSeminarAnalytics() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return loadEnhancedSeminarAnalytics(user.id);
}
