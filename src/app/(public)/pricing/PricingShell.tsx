"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function PricingShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const tabs = [
    { name: "Community", href: "/pricing/patients" },
    { name: "Students", href: "/pricing/students" },
    { name: "Doctors", href: "/pricing/doctors" },
  ];

  return (
    <div className="nc-pricing-shell min-h-dvh overflow-x-hidden bg-neuro-cream pb-20 pt-32">
      <div className="nc-safe-inline nc-pad-6 mx-auto max-w-7xl">

        {/* Unified Pricing Header */}
        <div className="nc-pricing-intro mb-16 space-y-4 text-center">
          <span className="text-neuro-orange font-black uppercase tracking-[0.4em] text-xs">Simple, Transparent Pricing</span>
          <h1 className="text-5xl md:text-5xl font-heading font-black text-neuro-navy">Plans That <span className="text-neuro-orange">Grow With You.</span></h1>
          <p className="text-gray-500 text-xl max-w-2xl mx-auto font-medium">
            Choose the plan that fits your practice. Joining is free.
          </p>
        </div>

        {/* Role Sub-Navigation (Tabs) */}
        <div className="nc-pricing-tabs mb-16 flex justify-center">
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-xl">
            {tabs.map((tab) => {
              const isActive = pathname === tab.href || (pathname === "/pricing" && tab.name === "Doctors");
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "px-8 py-3 rounded-xl font-bold transition-all text-sm uppercase tracking-widest",
                    isActive ? "bg-neuro-navy text-white shadow-lg" : "text-gray-400 hover:text-neuro-navy"
                  )}
                >
                  {tab.name}
                </Link>
              );
            })}
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
