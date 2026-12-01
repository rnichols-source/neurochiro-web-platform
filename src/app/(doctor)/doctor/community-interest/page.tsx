import { redirect } from 'next/navigation'

/** Job seekers now live inside Network. Old links land on the new tab. */
export default function CommunityInterestRedirect() {
  redirect('/doctor/network/job-seekers')
}
