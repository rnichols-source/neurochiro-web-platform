import { redirect } from 'next/navigation'

/** The old Grow tab was a list of links. Each one now has a plain home, so old links land on Refer. */
export default function NetworkGrowRedirect() {
  redirect('/doctor/network')
}
