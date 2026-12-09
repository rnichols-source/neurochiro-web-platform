"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

// Demo only. These buttons change what is on screen and send nothing anywhere.

export function DemoPerkActions({ code, website, partnerName }: { code: string; website: string; partnerName: string }) {
  const [revealed, setRevealed] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      <button type="button" className="min-h-11 rounded-xl bg-[#1E2D3B] px-4 text-sm font-bold text-white" onClick={() => setRevealed(true)}>
        Reveal code
      </button>
      {revealed ? (
        <p className="rounded-xl bg-[#F5F3EF] p-3 font-mono text-sm" data-demo-code>{code}</p>
      ) : (
        <p className="text-sm text-gray-500">Members unlock this perk in the portal.</p>
      )}
      {revealed ? (
        <a href={website} className="inline-flex min-h-11 items-center text-sm font-bold text-[#D66829]" target="_blank" rel="noopener noreferrer">
          Open the {partnerName} checkout
        </a>
      ) : null}
      {revealed ? <p className="text-xs text-gray-500">The checkout link runs through your NeuroChiro tracking link, so the click is counted for you.</p> : null}
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          if (amount) setSaved(amount);
          setAmount("");
        }}
      >
        <label className="flex min-h-11 flex-1 items-center gap-2 text-sm">
          I used this. Saved $
          <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" className="min-h-11 w-24 rounded-xl border px-2" />
        </label>
        <button type="submit" className="min-h-11 rounded-xl bg-gray-100 px-4 text-sm font-bold">Save</button>
      </form>
      {saved ? <p className="text-sm text-[#1E2D3B]">Recorded ${saved}. Your saved-this-year total includes it. (Example, nothing was saved.)</p> : null}
      <div className="flex flex-wrap gap-2" aria-label="Rate this partner">
        {[1, 2, 3, 4, 5].map((score) => (
          <button key={score} type="button" onClick={() => setRating(score)} className={`min-h-11 min-w-11 rounded-xl text-sm font-bold ${rating === score ? "bg-[#D66829] text-white" : "bg-gray-100"}`}>
            {score}
          </button>
        ))}
      </div>
      {rating ? <p className="text-sm text-[#1E2D3B]">Rated {partnerName} {rating}. Ratings feed your quarterly report.</p> : null}
    </div>
  );
}

export function DemoRegister({ label = "Save my seat", done = "You are registered. The Zoom link is in your email and on this page." }: { label?: string; done?: string }) {
  const [on, setOn] = useState(false);
  return on ? (
    <p className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-700">
      <CheckCircle2 className="h-4 w-4" /> {done}
    </p>
  ) : (
    <button type="button" onClick={() => setOn(true)} className="min-h-11 rounded-xl bg-[#D66829] px-5 text-sm font-bold text-white">
      {label}
    </button>
  );
}

export function DemoContact({ partnerName }: { partnerName: string }) {
  const [sent, setSent] = useState(false);
  const [shared, setShared] = useState(false);
  if (sent) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
        <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-green-500" />
        <p className="text-sm font-bold text-green-700">Request sent</p>
        <p className="mt-1 text-xs text-green-600">
          {shared
            ? `${partnerName} has your name, practice and email and will follow up.`
            : `Your details stay private. NeuroChiro will follow up with you about ${partnerName}.`}
        </p>
        <p className="mt-2 text-[11px] text-gray-500">Example only. On a real partner page this saves the request, emails the partner and shows in their dashboard.</p>
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5">
      <h3 className="mb-3 text-sm font-bold text-neuro-navy">Request Information</h3>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setShared(new FormData(event.currentTarget).get("share") === "on");
          setSent(true);
        }}
        className="space-y-3"
      >
        <input name="name" placeholder="Your name" className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-sm" />
        <input name="email" type="email" placeholder="Email" className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-sm" />
        <input name="clinic" placeholder="Clinic name (optional)" className="w-full rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-sm" />
        <textarea name="message" rows={2} placeholder="What are you interested in?" className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 p-2.5 text-sm" />
        <label className="flex items-start gap-2 text-xs text-gray-600">
          <input type="checkbox" name="share" className="mt-0.5 h-4 w-4 shrink-0 accent-[#D66829]" />
          <span>Share my name, practice and email with {partnerName} so they can follow up</span>
        </label>
        <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-lg bg-neuro-navy py-3 text-sm font-bold text-white">
          <Send className="h-4 w-4" /> Request Info
        </button>
      </form>
    </div>
  );
}
