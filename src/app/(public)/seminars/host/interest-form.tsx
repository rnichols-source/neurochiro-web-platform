"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { claimFoundingListing, createAddonCheckout, createHostPackageCheckout, submitHostInterest } from "../register-actions";
import type { SeminarAddonId, SeminarTierId } from "@/config/seminars";

export function HostInterestForm() {
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const result = await submitHostInterest(new FormData(event.currentTarget));
        if ("error" in result && result.error) {
          setFailed(true);
          setMessage(result.error);
          return;
        }
        setFailed(false);
        setMessage("Submitted for review. We'll write back.");
      }}
    >
      <input name="name" required placeholder="Your name" className="min-h-11 w-full rounded-xl border border-black/10 px-3 text-base" />
      <input name="email" type="email" required placeholder="Email" className="min-h-11 w-full rounded-xl border border-black/10 px-3 text-base" />
      <input name="org" placeholder="Organization" className="min-h-11 w-full rounded-xl border border-black/10 px-3 text-base" />
      <input name="website" placeholder="https://" className="min-h-11 w-full rounded-xl border border-black/10 px-3 text-base" />
      <input name="topics" placeholder="Topics, separated by commas" className="min-h-11 w-full rounded-xl border border-black/10 px-3 text-base" />
      <button type="submit" className="inline-flex min-h-11 items-center rounded-xl bg-neuro-orange-ink px-5 text-sm font-bold text-white">Apply to host</button>
      {message ? <p className={`text-sm ${failed ? "font-bold text-red-700" : "text-gray-600"}`}>{message}</p> : null}
    </form>
  );
}

function goTo(result: { url?: string | null; error?: string; loginUrl?: string }, setMessage: (value: string) => void) {
  if (result.error) {
    if (result.loginUrl) {
      window.location.href = result.loginUrl;
      return;
    }
    setMessage(result.error);
    return;
  }
  if (result.url) window.location.href = result.url;
}

export function PackageButton({ packageId, label, enabled, loggedIn, soldOut = false, primary = false }: { packageId: SeminarTierId; label: string; enabled: boolean; loggedIn: boolean; soldOut?: boolean; primary?: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const style = `inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-bold text-white ${primary ? "bg-neuro-orange-ink" : "bg-neuro-navy"}`;
  if (soldOut) return <p className="text-sm font-bold text-neuro-navy">Sold out this month. Apply below to get on next month&apos;s list.</p>;
  if (!enabled) return <p className="text-sm font-bold text-neuro-orange-ink">Coming soon. Apply below.</p>;
  if (!loggedIn) {
    const next = `/seminars/host?pkg=${packageId}`;
    return (
      <Link href={`/login?redirect=${encodeURIComponent(next)}`} className={style}>
        {label}
      </Link>
    );
  }
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        className={`${style} disabled:opacity-60`}
        onClick={async () => {
          setBusy(true);
          const result = await createHostPackageCheckout(packageId);
          setBusy(false);
          goTo(result as { url?: string | null; error?: string; loginUrl?: string }, setMessage);
        }}
      >
        {busy ? "Opening checkout..." : label}
      </button>
      {message ? <p className="mt-2 text-sm text-gray-600">{message}</p> : null}
    </div>
  );
}

export function ResumeCheckout({ packageId }: { packageId: SeminarTierId }) {
  const [message, setMessage] = useState("Opening checkout...");
  useEffect(() => {
    let cancel = false;
    createHostPackageCheckout(packageId).then((result) => {
      if (cancel) return;
      if ("error" in result) {
        setMessage(result.error);
        return;
      }
      if (result.url) window.location.href = result.url;
    });
    return () => {
      cancel = true;
    };
  }, [packageId]);
  return <p className="mt-4 text-sm font-bold text-neuro-navy">{message}</p>;
}

export function FoundingClaim({ eligible, loggedIn, autoStart }: { eligible: boolean; loggedIn: boolean; autoStart: boolean }) {
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const claim = async () => {
    setBusy(true);
    const result = await claimFoundingListing();
    setBusy(false);
    if ("error" in result) {
      if (result.loginUrl) {
        window.location.href = result.loginUrl;
        return;
      }
      setMessage(result.error);
      return;
    }
    setDone(true);
    setMessage("Your free listing is saved. Next, add your seminar from your dashboard and we will review it.");
  };
  useEffect(() => {
    if (autoStart && loggedIn && eligible) void claim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!loggedIn) {
    return (
      <Link href={`/login?redirect=${encodeURIComponent("/seminars/host?pkg=founding")}`} className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-neuro-orange-ink px-5 text-sm font-bold text-white">
        Log in to claim your free listing
      </Link>
    );
  }
  if (!eligible && !done) return <p className="mt-4 text-sm text-gray-600">You already have a host package, so the free first listing does not apply to this account.</p>;
  return (
    <div className="mt-4">
      {done ? (
        <Link href="/doctor/seminars" className="inline-flex min-h-11 items-center rounded-xl bg-neuro-navy px-5 text-sm font-bold text-white">Add your seminar</Link>
      ) : (
        <button type="button" disabled={busy} onClick={claim} className="inline-flex min-h-11 items-center rounded-xl bg-neuro-orange-ink px-5 text-sm font-bold text-white disabled:opacity-60">
          {busy ? "Saving..." : "Claim your free listing"}
        </button>
      )}
      {message ? <p className="mt-2 text-sm text-gray-600">{message}</p> : null}
    </div>
  );
}

export function AddonButton({ addonId, enabled, loggedIn }: { addonId: SeminarAddonId; enabled: boolean; loggedIn: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (!enabled) return <p className="text-sm font-bold text-neuro-orange-ink">Coming soon</p>;
  if (!loggedIn) {
    return (
      <Link href={`/login?redirect=${encodeURIComponent("/seminars/host#add-ons")}`} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white">
        Log in to add
      </Link>
    );
  }
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white disabled:opacity-60"
        onClick={async () => {
          setBusy(true);
          const result = await createAddonCheckout(addonId);
          setBusy(false);
          goTo(result as { url?: string | null; error?: string; loginUrl?: string }, setMessage);
        }}
      >
        {busy ? "Opening checkout..." : "Add"}
      </button>
      {message ? <p className="mt-2 text-sm text-gray-600">{message}</p> : null}
    </div>
  );
}
