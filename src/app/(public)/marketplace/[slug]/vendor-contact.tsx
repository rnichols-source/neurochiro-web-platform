"use client";

import { useState } from "react";
import { Send, Loader2, CheckCircle2 } from "lucide-react";
import { submitVendorInfoRequest } from "./info-request-actions";

export default function VendorContact({ vendorName, vendorSlug }: { vendorName: string; vendorSlug: string }) {
  const [done, setDone] = useState<null | { shared: boolean }>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const result = await submitVendorInfoRequest(vendorSlug, {
        name: String(fd.get("name") || ""),
        email: String(fd.get("email") || ""),
        clinic: String(fd.get("clinic") || ""),
        message: String(fd.get("message") || ""),
        shareContact: fd.get("share") === "on",
      });
      if ("error" in result) setError(result.error);
      else setDone({ shared: result.shared });
    } catch {
      setError("We could not send your request. Please try again.");
    }
    setLoading(false);
  };

  if (done) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center" role="status" data-info-request="sent">
        <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
        <p className="font-bold text-green-700 text-sm">Request sent</p>
        <p className="text-xs text-green-700 mt-1">
          {done.shared
            ? `${vendorName} has your name, practice and email and will follow up.`
            : `Your details stay private. NeuroChiro will follow up with you about ${vendorName}.`}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <h3 className="font-bold text-neuro-navy text-sm mb-3">Request Information</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input name="name" required maxLength={120} placeholder="Your name" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-neuro-orange" />
        <input name="email" type="email" required maxLength={200} placeholder="Email" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-neuro-orange" />
        <input name="clinic" maxLength={160} placeholder="Clinic name (optional)" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-neuro-orange" />
        <textarea name="message" rows={2} maxLength={2000} placeholder="What are you interested in?" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm resize-none focus:outline-neuro-orange" />
        <label className="flex items-start gap-2 text-xs text-gray-600">
          <input type="checkbox" name="share" className="mt-0.5 h-4 w-4 shrink-0 accent-[#D66829]" />
          <span>Share my name, practice and email with {vendorName} so they can follow up</span>
        </label>
        {error ? <p className="text-xs font-bold text-red-600" role="alert">{error}</p> : null}
        <button type="submit" disabled={loading} className="w-full py-3 bg-neuro-navy text-white font-bold rounded-lg text-sm hover:bg-neuro-navy-light transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {loading ? "Sending..." : "Request Info"}
        </button>
      </form>
    </div>
  );
}
