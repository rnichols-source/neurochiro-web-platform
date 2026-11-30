"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SeminarSectionTabs } from "@/components/admin/SeminarSectionTabs";
import { SEMINAR_HOST_TIERS } from "@/config/seminars";
import { createSeminarForHost, getFullLaunchStatus, lookupHost, type HostLookup } from "./actions";

const field = "min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-base";
const label = "block text-xs font-black uppercase tracking-widest text-gray-500";

export default function AdminNewSeminarPage() {
  const [hostEmail, setHostEmail] = useState("");
  const [host, setHost] = useState<HostLookup | null>(null);
  const [tier, setTier] = useState<"listed" | "boost" | "full_launch">("listed");
  const [cap, setCap] = useState<{ sold: number; cap: number; soldOut: boolean } | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string; slug?: string; warnings?: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getFullLaunchStatus().then(setCap).catch(() => setCap(null));
  }, []);

  const findHost = async () => {
    setHost(await lookupHost(hostEmail));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-8">
      <SeminarSectionTabs active="new" />
      <header>
        <h1 className="font-heading text-3xl font-black uppercase tracking-tight text-neuro-navy">New seminar listing</h1>
        <p className="mt-1 text-gray-500">Set up a listing for a host. Tick Publish to put it on /seminars right away.</p>
      </header>

      <form
        className="space-y-6"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setResult(null);
          const res = await createSeminarForHost(new FormData(event.currentTarget));
          setBusy(false);
          if (!res.ok) {
            setResult({ ok: false, message: res.error });
            return;
          }
          setResult({ ok: true, message: res.published ? "Published." : "Saved as a draft (not public yet).", slug: res.slug, warnings: res.warnings });
          getFullLaunchStatus().then(setCap).catch(() => {});
        }}
      >
        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="font-black text-neuro-navy">Host</h2>
          <div className="flex gap-2">
            <input name="host_email" type="email" value={hostEmail} onChange={(e) => setHostEmail(e.target.value)} placeholder="Host account email (optional)" className={field} />
            <button type="button" onClick={findHost} className="min-h-11 rounded-xl bg-gray-100 px-4 text-sm font-bold text-neuro-navy">Look up</button>
          </div>
          {host ? (
            host.profile ? (
              <div className="text-sm text-gray-600">
                <p>Found {host.profile.full_name || host.profile.email}{host.doctorSlug ? ` (directory: ${host.doctorSlug})` : ""}.</p>
                <label className={`${label} mt-3`} htmlFor="package_row_id">Use a host package credit</label>
                <select id="package_row_id" name="package_row_id" className={field} defaultValue="">
                  <option value="">None</option>
                  {host.packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id} disabled={pkg.status !== "active" || pkg.seminars_used >= pkg.seminars_total}>
                      {pkg.package_id} ({pkg.source || "stripe"}): {pkg.seminars_total - pkg.seminars_used} of {pkg.seminars_total} listings left
                      {pkg.boosts_total ? `, ${(pkg.boosts_total || 0) - (pkg.boosts_used || 0)} Boosts left` : ""}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-sm text-amber-700">No account with that email. You can still save the listing without a linked account.</p>
            )
          ) : null}
          <div>
            <label className={label} htmlFor="host_name">Host name shown on the page</label>
            <input id="host_name" name="host_name" placeholder="Organization or doctor name" className={field} />
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="font-black text-neuro-navy">Package</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="tier">Tier</label>
              <select id="tier" name="tier" value={tier} onChange={(e) => setTier(e.target.value as typeof tier)} className={field}>
                {(["listed", "boost", "full_launch"] as const).map((id) => (
                  <option key={id} value={id}>{SEMINAR_HOST_TIERS[id].name} (${SEMINAR_HOST_TIERS[id].priceUsd})</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="payment_status">Payment</label>
              <select id="payment_status" name="payment_status" className={field} defaultValue="pending">
                <option value="pending">Not paid yet</option>
                <option value="paid">Paid (outside checkout)</option>
                <option value="founding_free">Founding free listing</option>
                <option value="host_partner_credit">Host Partner credit</option>
                <option value="exempt">Exempt</option>
              </select>
            </div>
          </div>
          {tier === "full_launch" && cap ? (
            <p className={`text-sm ${cap.soldOut ? "font-bold text-red-700" : "text-gray-600"}`}>
              Full Launch this month: {cap.sold} of {cap.cap} used.
              {cap.soldOut ? (
                <label className="ml-2 inline-flex items-center gap-2"><input type="checkbox" name="override_cap" /> Override the cap</label>
              ) : null}
            </p>
          ) : null}
          {SEMINAR_HOST_TIERS[tier].featuredDays ? <p className="text-sm text-gray-600">Featured for {SEMINAR_HOST_TIERS[tier].featuredDays} days from today.</p> : null}
        </section>

        <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5">
          <h2 className="font-black text-neuro-navy">Seminar</h2>
          <div><label className={label} htmlFor="title">Title</label><input id="title" name="title" required className={field} /></div>
          <div><label className={label} htmlFor="tagline">Tagline</label><input id="tagline" name="tagline" className={field} /></div>
          <div><label className={label} htmlFor="description">Description</label><textarea id="description" name="description" rows={5} className={`${field} py-2`} /></div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div><label className={label} htmlFor="start_date">Start date</label><input id="start_date" name="start_date" type="date" required className={field} /></div>
            <div><label className={label} htmlFor="end_date">End date</label><input id="end_date" name="end_date" type="date" className={field} /></div>
            <div><label className={label} htmlFor="start_time">Starts</label><input id="start_time" name="start_time" type="time" className={field} /></div>
            <div><label className={label} htmlFor="end_time">Ends</label><input id="end_time" name="end_time" type="time" className={field} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className={label} htmlFor="city">City</label><input id="city" name="city" className={field} /></div>
            <div><label className={label} htmlFor="state">State or region</label><input id="state" name="state" className={field} /></div>
            <div><label className={label} htmlFor="country">Country</label><input id="country" name="country" defaultValue="United States" className={field} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="venue_name">Venue</label><input id="venue_name" name="venue_name" className={field} /></div>
            <div><label className={label} htmlFor="venue_address">Venue address</label><input id="venue_address" name="venue_address" className={field} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className={label} htmlFor="format">Format</label>
              <select id="format" name="format" className={field} defaultValue="in_person">
                <option value="in_person">In person</option>
                <option value="virtual">Virtual</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div><label className={label} htmlFor="price_from">Ticket price from</label><input id="price_from" name="price_from" type="number" min="0" step="1" className={field} /></div>
            <div><label className={label} htmlFor="currency">Currency</label><input id="currency" name="currency" placeholder="USD" className={field} /></div>
          </div>
          <div><label className={label} htmlFor="registration_link">Registration link (https)</label><input id="registration_link" name="registration_link" type="url" required placeholder="https://" className={field} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="instructor_name">Lead speaker</label><input id="instructor_name" name="instructor_name" className={field} /></div>
            <div><label className={label} htmlFor="ce_hours">CE hours</label><input id="ce_hours" name="ce_hours" type="number" min="0" step="0.5" className={field} /></div>
          </div>
          <div><label className={label} htmlFor="image_url">Image URL</label><input id="image_url" name="image_url" type="url" className={field} /></div>
          <div><label className={label} htmlFor="topics">Topics (comma separated)</label><input id="topics" name="topics" className={field} /></div>
        </section>

        <label className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-5 text-sm font-bold text-neuro-navy">
          <input type="checkbox" name="publish" defaultChecked /> Publish now (shows on /seminars)
        </label>

        <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-neuro-navy px-6 text-sm font-bold text-white disabled:opacity-60">
          {busy ? "Saving..." : "Save listing"}
        </button>
        {result ? (
          <div className={`rounded-2xl p-4 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
            <p className="font-bold">{result.message}</p>
            {result.slug ? <p className="mt-1"><Link className="underline" href={`/seminars/${result.slug}`}>/seminars/{result.slug}</Link></p> : null}
            {result.warnings?.map((w) => <p key={w} className="mt-1 text-amber-800">{w}</p>)}
          </div>
        ) : null}
      </form>
    </div>
  );
}
