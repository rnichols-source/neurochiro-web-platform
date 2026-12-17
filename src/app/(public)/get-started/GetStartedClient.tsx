"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Loader2, Shield, Users, BarChart3, MessageSquare, Briefcase, Calendar, Star, Zap } from "lucide-react";
import { ApplicationPlanPicker } from "@/components/applications/ApplicationPlanPicker";
import { FlowProgress } from "@/components/applications/FlowProgress";
import type { BillingCycle, DoctorPlanId, OfferCurrency, PublicTierOffer } from "@/lib/membership-levels";
import { APPLICATION_SMS_CONSENT } from "@/lib/applications/consent";
import { APPLICATION_COUNTRIES } from "@/lib/applications/countries";
import { LISTING_PASSWORD_EMAIL } from "@/lib/applications/existing-listing";
import { toApplicationE164 } from "@/lib/applications/phone";
import { currencyForCountry } from "@/lib/applications/prices";
import { continueAfterAccount } from "@/lib/applications/resume-path";
import { changeCountryLabel, countryPagePath, currencyName, nextSignupCountry } from "@/lib/applications/visitor-country";
import { COUNTRY_PAGES } from "@/lib/country-pages";
import { withReferralQuery } from "@/lib/member-referrals/logic";
import { createFreeAccount } from "./actions";
import { createClient } from "@/lib/supabase";

type Role = "doctor" | "student";

function GetStartedInner({
  applicationFlow,
  referralSlug,
  referredBy,
  initialCountry,
  monthlyLabel,
  annualLabel,
  extraOffice,
  offersByCurrency,
}: {
  applicationFlow: boolean
  referralSlug: string
  referredBy: string | null
  initialCountry: string
  monthlyLabel: string
  annualLabel: string
  extraOffice: string
  offersByCurrency: Record<OfferCurrency, PublicTierOffer[]>
}) {
  const searchParams = useSearchParams();
  const paramRole = searchParams.get("role") as Role | null;
  const paramChiroscore = searchParams.get("chiroscore");
  const paramCity = searchParams.get("city");
  const paramState = searchParams.get("state");
  const paramPlan = searchParams.get("cycle") === "annual" || searchParams.get("plan") === "annual" ? "annual" : "monthly";
  const paramTier = searchParams.get("tier");
  const startingTier: DoctorPlanId = paramTier === "growth" || paramTier === "done_for_you" ? paramTier : "member";
  const referralCode = searchParams.get("ref") || referralSlug || "";

  const [role, setRole] = useState<Role>(paramRole === "student" ? "student" : "doctor");
  const [tier, setTier] = useState<DoctorPlanId>(startingTier);
  const [cycle, setCycle] = useState<BillingCycle>(paramPlan);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [country, setCountry] = useState(initialCountry);
  const countrySelectRef = useRef<HTMLSelectElement>(null);
  const [countryTouched, setCountryTouched] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [accountExists, setAccountExists] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [success, setSuccess] = useState(false);
  const doctorFlow = applicationFlow && role === "doctor";
  const continuePath = withReferralQuery(`/doctor/apply?step=2&tier=${tier}&cycle=${cycle}`, referralCode);
  const currency = currencyForCountry(country);
  const offers = offersByCurrency[currency as OfferCurrency] || offersByCurrency.USD;

  useEffect(() => {
    if (!doctorFlow || countryTouched) return;
    setCountry((current) => nextSignupCountry({ current, touched: false, phone, email }));
  }, [doctorFlow, email, phone, countryTouched]);

  const changeCountry = () => {
    const select = countrySelectRef.current;
    if (!select) return;
    select.scrollIntoView({ behavior: "smooth", block: "center" });
    select.focus();
    try { select.showPicker?.(); } catch { /* picker needs a user gesture on some browsers */ }
  };
  function chooseTier(next: DoctorPlanId) {
    const offer = offers.find((item) => item.tier === next);
    if (!offer) return;
    if (cycle === "annual" ? !offer.annualAvailable : !offer.monthlyAvailable) return;
    setTier(next);
  }
  function chooseCycle(next: BillingCycle) {
    const offer = offers.find((item) => item.tier === tier);
    const open = offer ? (next === "annual" ? offer.annualAvailable : offer.monthlyAvailable) : false;
    setCycle(next);
    if (!open) setTier("member");
  }
  const countryPage = countryPagePath(country);
  const countryPageName = countryPage ? COUNTRY_PAGES[country]?.name : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) { setError("Registration failed."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    setError("");
    setAccountExists(false);
    setCheckEmail(false);

    if (doctorFlow) {
      if (/[a-z@]/i.test(phone)) {
        setError("Enter a mobile number, not an email.");
        setLoading(false);
        return;
      }
      if (!toApplicationE164(phone, country)) {
        setError(country === "OTHER"
          ? "Enter a mobile number with + and the country code."
          : "Enter a mobile number for the country you selected.");
        setLoading(false);
        return;
      }
    }

    const result = await createFreeAccount({
      name,
      email,
      password,
      role,
      phone,
      country: doctorFlow ? country : undefined,
      smsConsent: doctorFlow ? smsConsent : undefined,
      referralCode,
    });
    if ("checkEmail" in result && result.checkEmail) {
      setCheckEmail(true);
      setLoading(false);
      return;
    }
    if (result.error) {
      setError(result.error);
      setAccountExists(result.error.includes("already exists"));
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error: loginErr } = await supabase.auth.signInWithPassword({ email, password });

    if (result.nextPath) {
      window.location.href = continueAfterAccount(!loginErr, result.nextPath ? withReferralQuery(result.nextPath, referralCode) : continuePath);
      return;
    }

    if (loginErr) {
      setSuccess(true);
      setLoading(false);
      return;
    }

    if (role === "doctor") {
      window.location.href = "/doctor/onboarding";
    } else {
      window.location.href = `/student/subscribe?plan=${paramPlan}`;
    }
  };

  if (checkEmail) {
    return (
      <div className="min-h-dvh bg-neuro-cream flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl p-10">
            <h1 className="text-2xl font-heading font-black text-neuro-navy mb-2">{LISTING_PASSWORD_EMAIL}</h1>
            <p className="text-gray-500">The link goes to the email address already on the listing. The password from this form was not saved.</p>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-dvh bg-neuro-cream flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl p-10">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-heading font-black text-neuro-navy mb-2">You are in</h1>
            <p className="text-gray-500 mb-4">
              {role === "doctor"
                ? (applicationFlow
                  ? "Your account is saved. Log in and you will continue at practice details. The card is not charged unless you are approved."
                  : "Your account is created. Log in to watch your onboarding videos, about 9 minutes, and get started.")
                : "Your account is created. Log in to choose $33/month or $333/year."}
            </p>

            <Link
              href={role === "doctor" && applicationFlow ? continueAfterAccount(false, continuePath) : "/login"}
              className="w-full py-4 bg-neuro-orange text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-neuro-orange/90 transition-colors"
            >
              Log In Now
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const doctorFeatures = [
    { icon: Users, label: "Eight short onboarding videos, about 9 minutes" },
    { icon: Shield, label: "Network profile with SEO driving patients to you" },
    { icon: MessageSquare, label: "Patient leads forwarded directly to you" },
    { icon: Zap, label: "Featured on The Weekly Adjustment (live show)" },
    { icon: Star, label: "Spotlight interview on YouTube + video clips" },
    { icon: BarChart3, label: "Content rotation to our audience" },
    { icon: Calendar, label: "Monthly growth report with stats + city ranking" },
    { icon: Briefcase, label: "Full practice tools (analytics, jobs, ChiroMatch)" },
  ];

  const studentFeatures = [
    { icon: Users, label: "Eight short onboarding videos, about 9 minutes" },
    { icon: Star, label: "Monthly group call with Dr. Ray" },
    { icon: Briefcase, label: "ChiroMatch job matching" },
    { icon: Shield, label: "Academy courses + interview prep" },
    { icon: BarChart3, label: "Financial planner with salary data" },
    { icon: Zap, label: "Contract Lab for reviewing offers" },
  ];

  const inputClass = "w-full min-h-11 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:outline-none focus:border-neuro-orange"

  return (
    <div className="nc-flow-page min-h-dvh overflow-x-hidden bg-neuro-cream pt-24 pb-32">
      {doctorFlow ? (
        <div className="mx-auto mb-6 max-w-5xl px-4">
          <ApplicationPlanPicker
            offers={offers}
            tier={tier}
            cycle={cycle}
            extraOffice={currency === "USD" ? extraOffice : ""}
            onTier={chooseTier}
            onCycle={chooseCycle}
          />
        </div>
      ) : null}
      <div className="max-w-md mx-auto px-4 sm:px-6">
        {/* Contextual Banners */}
        {paramChiroscore && (
          <div className="bg-neuro-navy rounded-2xl p-4 mb-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-neuro-orange/10 flex items-center justify-center shrink-0">
              <span className="text-lg font-black text-neuro-orange">{paramChiroscore}</span>
            </div>
            <div>
              <p className="text-white font-bold text-sm">Your ChiroScore: {paramChiroscore}/100</p>
              <p className="text-gray-400 text-xs">Sign up to see your full breakdown and career tools.</p>
            </div>
          </div>
        )}
        {paramCity && paramState && (
          <div className="bg-neuro-navy rounded-2xl p-4 mb-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">Claim your spot in {paramCity}, {paramState}</p>
              <p className="text-gray-400 text-xs">Be found by patients searching your area.</p>
            </div>
          </div>
        )}

        {doctorFlow ? <FlowProgress step={1} /> : null}

        {/* Header */}
        <div className={doctorFlow ? "mb-6" : "text-center mb-8"}>
          <h1 className="text-3xl font-heading font-black text-neuro-navy mb-2">
            {doctorFlow ? "You and your account" : role === "doctor" ? "Join as a Member" : "Join NeuroChiro Student"}
          </h1>
          <p className="text-gray-500">
            {doctorFlow
              ? "This is step 1 of 4. Your level is chosen above. Next is how you practice, then your office, then the card. The card is not charged unless you are approved. You can change the level before you pay."
              : role === "doctor"
              ? "Full practice growth. Personal onboarding. Weekly promotion."
              : "Career tools, mentorship, and a monthly call with Dr. Ray."}
          </p>
        </div>

        {doctorFlow ? (
          <>
            <div className="mb-4">
              <p className="text-base text-neuro-navy/70">{currency === "USD" ? "Prices above are in US dollars. You pay the level you select, only if you are approved." : "You pay the level you select, only if you are approved."}</p>
              <button
                type="button"
                onClick={changeCountry}
                className="mt-1 min-h-11 text-left text-sm font-bold text-neuro-orange underline underline-offset-2"
              >
                {changeCountryLabel(country)}
              </button>
              {countryPage && countryPageName ? (
                <p className="text-sm text-neuro-navy/70">
                  <Link href={countryPage} className="font-bold text-neuro-orange hover:underline">See NeuroChiro in {countryPageName}</Link>
                </p>
              ) : null}
            </div>
            <ul className="mb-6 space-y-2 text-base text-neuro-navy">
              <li>Patients searching for nervous system chiropractors near them find you.</li>
              <li>Patient request alerts come by text and by email.</li>
              <li>You are only charged if you are approved.</li>
            </ul>
          </>
        ) : null}

        {doctorFlow ? null : (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6">
            <p className="text-xs font-bold text-neuro-orange uppercase tracking-widest mb-3">What You Get Every Month</p>
            <div className="grid grid-cols-2 gap-2">
              {(role === "doctor" ? doctorFeatures : studentFeatures).map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <f.icon className="w-4 h-4 text-neuro-orange shrink-0" />
                  <span className="text-gray-600">{f.label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-3">
              {role === "doctor" ? `${monthlyLabel}, 6-month commitment, or ${annualLabel}. You sign the membership agreement from your welcome email after you join.` : "$33/month or $333/year. Cancel anytime."}
            </p>
          </div>
        )}

        {/* Form */}
        {referredBy ? <p className="text-center text-sm font-bold text-neuro-navy">Referred by {referredBy}</p> : null}
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border-2 border-neuro-orange p-4 sm:p-8 shadow-lg space-y-4">
          {/* Role selector */}
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setRole("doctor")}
              className={`min-h-11 py-3 rounded-xl text-base font-bold transition-all border-2 ${role === "doctor" ? "bg-neuro-orange text-white border-neuro-orange" : "bg-white text-gray-500 border-gray-200"}`}>
              Doctor
            </button>
            <button type="button" onClick={() => setRole("student")}
              className={`min-h-11 py-3 rounded-xl text-base font-bold transition-all border-2 ${role === "student" ? "bg-neuro-orange text-white border-neuro-orange" : "bg-white text-gray-500 border-gray-200"}`}>
              Student
            </button>
          </div>

          <input type="text" required value={name} onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder="Full name"
            className={inputClass} />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            inputMode="email" autoComplete="email"
            placeholder="Email address"
            className={inputClass} />
          <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)}
            inputMode="tel" autoComplete="tel"
            placeholder="Mobile number"
            className={inputClass} />
          {doctorFlow ? (
            <>
              <label className="block text-sm font-bold text-neuro-navy">
                Country
                <select
                  ref={countrySelectRef}
                  required
                  value={country}
                  onChange={(event) => { setCountryTouched(true); setCountry(event.target.value); }}
                  className={inputClass}
                >
                  {APPLICATION_COUNTRIES.map((item) => (
                    <option key={item.code} value={item.code}>{item.name}</option>
                  ))}
                </select>
              </label>
              <p className="text-sm text-neuro-navy/80">{currency === "USD" ? `Office country: ${currencyName(currency)} (${currency}). Membership prices on this page are in US dollars.` : `Office country: ${currencyName(currency)} (${currency}).`}</p>
              <label className="flex min-h-11 items-start gap-3 text-base text-neuro-navy">
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5"
                  checked={smsConsent}
                  onChange={(event) => setSmsConsent(event.target.checked)}
                />
                <span><span className="font-bold">Optional. </span>{APPLICATION_SMS_CONSENT}</span>
              </label>
            </>
          ) : null}
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            placeholder="Create password (6+ characters)"
            className={inputClass} />

          {/* Honeypot */}
          <div className="absolute -left-[9999px]" aria-hidden="true">
            <input type="text" name="website_url" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
          </div>

          {error && <p role="alert" className="text-base text-red-500 font-medium">{error}</p>}
          {(accountExists || error.includes("Log in")) && doctorFlow ? (
            <Link href={continueAfterAccount(false, continuePath)} className="flex min-h-11 items-center justify-center text-center text-base font-bold text-neuro-orange hover:underline">
              Log in and continue your application
            </Link>
          ) : null}

          <div className="nc-bleed-bar nc-flow-cta fixed inset-x-0 bottom-0 z-30 !mb-0 border-t border-black/10 bg-white py-3">
          <div>
          <button type="submit" disabled={loading}
            className="mx-auto flex min-h-11 w-full max-w-md py-4 bg-neuro-orange text-white text-base font-bold rounded-xl items-center justify-center gap-2 hover:bg-neuro-orange/90 transition-colors disabled:opacity-50">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            {loading ? "Saving…" : doctorFlow ? "Continue" : role === "doctor" ? `Join, ${monthlyLabel}` : "Join Free"}
          </button>
          </div>
          </div>

          <p className="text-center text-xs text-gray-400">
            {doctorFlow
              ? "We'll save your account and open practice details."
              : role === "doctor"
              ? "Onboarding videos, about 9 minutes, included."
              : "Includes monthly group call with Dr. Ray."}
          </p>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6">
          Already a member?{" "}
          <Link href={doctorFlow ? continueAfterAccount(false, continuePath) : "/login"} className="text-neuro-orange font-bold hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}

export default function GetStartedClient({
  applicationFlow,
  referralSlug = "",
  referredBy = null,
  initialCountry = "US",
  monthlyLabel,
  annualLabel,
  extraOffice,
  offersByCurrency,
}: {
  applicationFlow: boolean
  referralSlug?: string
  referredBy?: string | null
  initialCountry?: string
  monthlyLabel: string
  annualLabel: string
  extraOffice: string
  offersByCurrency: Record<OfferCurrency, PublicTierOffer[]>
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-neuro-cream flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-neuro-orange" /></div>}>
      <GetStartedInner applicationFlow={applicationFlow} referralSlug={referralSlug} referredBy={referredBy} initialCountry={initialCountry} monthlyLabel={monthlyLabel} annualLabel={annualLabel} extraOffice={extraOffice} offersByCurrency={offersByCurrency} />
    </Suspense>
  );
}
