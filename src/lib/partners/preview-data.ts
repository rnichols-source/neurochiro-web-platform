/**
 * Example screens for /partners/preview. Every partner, event, and number here is made up.
 * Live doctor and partner portals read Supabase and do not use this file.
 */

import type { PartnerCard, PartnerDeliverableView, PartnerEventView } from './member-flow.ts'
import type { MonthlyEmailDraft } from './monthly-email.ts'

export const PREVIEW_BANNER = 'Example screens for review. Summit Supplements and Northline Tables are made-up partners. Nothing here is a live listing. There are no live partners yet.'

export const PREVIEW_PARTNERS: PartnerCard[] = [
  {
    id: 'preview-summit',
    slug: 'summit-supplements',
    name: 'Summit Supplements',
    shortDescription: 'Practitioner-grade supplements made for nervous system focused offices.',
    category: 'Professional supplements',
    logoUrl: null,
    perkTitle: '20% off a first office order, plus free shipping',
    perkId: 'preview-summit-perk',
  },
  {
    id: 'preview-northline',
    slug: 'northline-tables',
    name: 'Northline Tables',
    shortDescription: 'Adjusting tables built for nervous system focused practices.',
    category: 'Adjusting tables',
    logoUrl: null,
    perkTitle: 'Member pricing on a first table order',
    perkId: 'preview-northline-perk',
  },
]

export const PREVIEW_EVENTS: PartnerEventView[] = [
  {
    id: 'preview-demo',
    vendorId: 'preview-summit',
    vendorName: 'Summit Supplements',
    vendorSlug: 'summit-supplements',
    kind: 'demo',
    title: 'Summit Supplements live demo',
    description: 'A short Zoom demo for member doctors, with time for questions.',
    startsAt: '2027-01-15T18:00:00.000Z',
    joinUrl: 'https://www.neurochiro.co/doctor/events',
    replayUrl: null,
    assetUrl: null,
    published: true,
  },
  {
    id: 'preview-live',
    vendorId: 'preview-northline',
    vendorName: 'Northline Tables',
    vendorSlug: 'northline-tables',
    kind: 'weekly_adjustment',
    title: 'Northline Tables on The Weekly Adjustment',
    description: 'Guest spot on Dr. Ray\'s Instagram Live show.',
    startsAt: '2027-01-22T01:00:00.000Z',
    joinUrl: 'https://instagram.com/neurochiro',
    replayUrl: null,
    assetUrl: null,
    published: true,
  },
  {
    id: 'preview-replay',
    vendorId: 'preview-summit',
    vendorName: 'Summit Supplements',
    vendorSlug: 'summit-supplements',
    kind: 'demo',
    title: 'Summit Supplements demo replay',
    description: 'The replay stays in the doctor portal after the live demo.',
    startsAt: '2026-12-10T18:00:00.000Z',
    joinUrl: null,
    replayUrl: 'https://www.neurochiro.co/doctor/events',
    assetUrl: null,
    published: true,
  },
]

export const PREVIEW_DELIVERABLES: PartnerDeliverableView[] = [
  { id: 'd1', kind: 'email_feature', periodLabel: 'January 2027', scheduledFor: '2027-01-08', status: 'planned', notes: 'Monthly doctor email' },
  { id: 'd2', kind: 'social_post', periodLabel: 'This week', scheduledFor: '2027-01-06', status: 'planned', notes: 'One post or story' },
  { id: 'd3', kind: 'weekly_adjustment', periodLabel: 'Q1 2027', scheduledFor: '2027-01-22', status: 'planned', notes: null },
  { id: 'd4', kind: 'demo', periodLabel: 'Q1 2027', scheduledFor: '2027-01-15', status: 'planned', notes: null },
  { id: 'd5', kind: 'report', periodLabel: 'Q1 2027', scheduledFor: '2027-03-31', status: 'planned', notes: 'Clicks and doctor requests' },
]

export const PREVIEW_EMAIL: MonthlyEmailDraft = {
  subject: 'This month at NeuroChiro',
  previewText: 'A partner perk, upcoming events, and a short note from the community.',
  communityNews: 'Example community note. Replace this with a real update before any send.',
  spotlight: 'Example spotlight slot. Leave it empty until a real member story is ready.',
  seminarsNote: 'Example seminar slot. Add confirmed dates only.',
  partner: {
    name: 'Summit Supplements',
    slug: 'summit-supplements',
    perkTitle: '20% off a first office order, plus free shipping',
    headline: 'A member perk for offices that keep a small supplement shelf.',
    body: 'This is example copy for the monthly email preview. It is not a live partner feature.',
  },
  events: [
    { title: 'Summit Supplements live demo', whenLabel: 'Jan 15, 2027', kindLabel: 'Live demo', href: 'https://www.neurochiro.co/doctor/events' },
    { title: 'Northline Tables on The Weekly Adjustment', whenLabel: 'Jan 21, 2027', kindLabel: 'The Weekly Adjustment', href: 'https://www.neurochiro.co/doctor/events' },
  ],
  replays: [
    { title: 'Summit Supplements demo replay', whenLabel: 'Dec 10, 2026', kindLabel: 'Live demo', href: 'https://www.neurochiro.co/doctor/events' },
  ],
}
