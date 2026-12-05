/**
 * Copy for the "you finished the onboarding videos" email.
 * Pure: the caller passes the booking links and wraps the body in the shared
 * NeuroChiro email template. No sign-off, because the mail client adds the signature.
 */

export type InterviewLinksInput = {
  firstName: string | null | undefined
  spotlightUrl: string
  igLiveUrl: string
}

function button(url: string, text: string): string {
  return `<div style="text-align:center;margin:24px 0;">
  <a href="${url}" style="display:inline-block;background-color:#D66829;color:#FFFFFF;padding:16px 32px;text-decoration:none;border-radius:12px;font-weight:900;font-size:14px;letter-spacing:1px;text-transform:uppercase;">${text}</a>
</div>`
}

function cleanName(name: string | null | undefined): string {
  const text = (name || '').replace(/^dr\.?\s+/i, '').trim()
  return text || 'Doctor'
}

export function interviewLinksSubject(firstName: string | null | undefined): string {
  return `Your two interview links, Dr. ${cleanName(firstName)}`
}

export function interviewLinksBody(input: InterviewLinksInput): string {
  const name = cleanName(input.firstName)
  return `<h1>You finished the onboarding videos, Dr. ${name}.</h1>

<p>Thank you for taking the time. Here are your two interview booking links, so you can grab your spots.</p>

<h2>NeuroChiro Spotlight</h2>
<p>A recorded conversation about your story and your practice. We turn it into a podcast episode and a YouTube video, plus short clips that help patients find you.</p>

${button(input.spotlightUrl, 'Book Your Spotlight Interview')}

<h2>The Weekly Adjustment (IG Live)</h2>
<p>A shorter, more casual conversation that goes live on Instagram. Patients get to meet you, and your name and face show up in front of our audience.</p>

${button(input.igLiveUrl, 'Book Your IG Live Slot')}

<p>Pick any time that works for you. If none of them do, reply to this email and we will find one.</p>`
}


/** Keep this under 300 characters so it fits a single text. Includes the same STOP line as other doctor texts. */
export function interviewLinksSms(input: InterviewLinksInput): string {
  const name = cleanName(input.firstName)
  return `Dr. ${name}, you finished your NeuroChiro onboarding videos. Book your two interviews: Spotlight ${input.spotlightUrl} IG Live ${input.igLiveUrl} Reply STOP to opt out.`
}
