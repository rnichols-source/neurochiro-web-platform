"use client";

import { X, Check, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { DOCTOR_PRO_FEATURES_FULL } from "@/lib/membership-value";
import { doctorCheckoutPrice } from "@/lib/portal/checkout-price";
import { useMemberPrice } from "@/components/doctor/MemberPriceProvider";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTier?: string;
  userId?: string;
  highlightFeature?: string;
}

export default function UpgradeModal({ isOpen, onClose, currentTier = "free", userId, highlightFeature }: UpgradeModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const memberPrice = useMemberPrice();
  const price = memberPrice
    ? { monthly: memberPrice.monthlyShort, monthlyWithUnit: memberPrice.monthlySlash, lockLine: memberPrice.lockLine }
    : doctorCheckoutPrice();

  const handleUpgrade = async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billing: "monthly", tier: "pro" }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || "Something went wrong. Please try again.");
      }
    } catch (err) {
      console.error("Checkout error:", err);
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-md bg-[#0F172A] rounded-3xl border border-white/10 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="p-8 pb-4 flex items-start justify-between">
              <div>
                <p className="text-neuro-orange text-xs font-black uppercase tracking-[0.2em] mb-2">Upgrade Your Practice</p>
                <h2 className="text-2xl font-black text-white">Go Pro</h2>
                <p className="text-gray-500 text-sm mt-1">Everything unlocked. One simple price.</p>
              </div>
              <button onClick={onClose} className="p-2 text-gray-500 hover:text-white hover:bg-white/5 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Price */}
            <div className="px-8 pb-4">
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-bold text-white">{price.monthly}</span>
                <span className="text-gray-500 font-bold">/mo</span>
              </div>
              <p className="text-gray-500 text-xs mt-1">{price.lockLine}. Personal onboarding, weekly promotion, patient leads. Founding rates stay as they are.</p>
            </div>

            {/* Features */}
            <div className="px-8 pb-6">
              <div className="grid grid-cols-1 gap-2">
                {DOCTOR_PRO_FEATURES_FULL.map((feature) => (
                  <div key={feature} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-neuro-orange flex-shrink-0" />
                    <span className={`text-sm ${feature === highlightFeature ? 'text-white font-bold' : 'text-gray-400'}`}>
                      {feature}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="p-8 pt-2">
              <button
                onClick={handleUpgrade}
                disabled={loading}
                className="w-full py-4 bg-neuro-orange text-white rounded-xl font-black text-sm uppercase tracking-wider shadow-lg shadow-neuro-orange/20 hover:bg-neuro-orange/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? "Redirecting..." : <><Zap className="w-4 h-4" /> Upgrade to Pro, {price.monthlyWithUnit}</>}
              </button>
              {error && (
                <p className="text-red-400 text-xs text-center mt-3">{error}</p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
