import Link from "next/link";
import { PlaceIcon, RocketIcon, MessagesIcon } from "@/components/doctor/icons";
import { DOCTOR_PLACES } from "@/lib/doctor/places";
import { demoHref, type DemoTier } from "@/lib/partner-demo/data";
import { ExampleBadge } from "./demo-bar";
import "@/styles/doctor-portal.css";

type Active = "synapse" | "sessions" | "weekly";

// A static copy of the doctor portal shell (src/components/doctor/shell.tsx) for the partner demo.
// It does not sign anyone in and links only to other demo pages.
export default function DemoPortalFrame({ tier, active, title, children }: { tier: DemoTier; active: Active; title: string; children: React.ReactNode }) {
  const more: { key: Active | "messages" | "billing"; label: string; href: string | null }[] = [
    { key: "messages", label: "Messages", href: null },
    { key: "synapse", label: "Synapse (member deals)", href: demoHref(tier.key, "portal") },
    ...(tier.sessions > 0
      ? ([
          { key: "sessions", label: "Teaching sessions", href: demoHref(tier.key, "session") },
          { key: "weekly", label: "The Weekly Adjustment", href: demoHref(tier.key, "weekly-adjustment") },
        ] as const)
      : []),
    { key: "billing", label: "Billing", href: null },
  ];

  return (
    <div className="portal">
      <div className="doctor-portal flex min-h-dvh bg-[#F5F3EF] text-[#15202B]">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-hidden border-r border-[#ECE8E1] bg-white px-4 py-6 lg:flex">
          <div className="mb-3 flex items-center gap-2.5 px-2">
            <span className="grid h-[38px] w-[38px] place-items-center rounded-xl bg-[#F5F3EF]">
              <img src="/logo-mark.png" alt="" className="h-[30px] w-[30px] object-contain" />
            </span>
            <span className="min-w-0">
              <span className="dp-ui block text-[14px] font-extrabold tracking-[0.08em] text-[#15202B]">NEUROCHIRO</span>
              <span className="dp-ui block text-[12px] font-extrabold tracking-[0.08em] text-[#5b6773]">DOCTOR PORTAL</span>
            </span>
          </div>
          <nav className="flex min-h-0 flex-1 flex-col" aria-label="Doctor portal (example)">
            <div className="flex shrink-0 flex-col gap-1.5">
              {(["today", "people", "care", "network"] as const).map((id) => {
                const item = DOCTOR_PLACES[id];
                return (
                  <span key={id} className="relative flex min-h-11 items-center gap-3 rounded-[14px] px-3 dp-ui text-[16px]" style={{ color: "#3d4a57", fontWeight: 700 }}>
                    <span className="grid h-[38px] w-[38px] place-items-center rounded-xl" style={{ background: item.tint, color: item.ink }}>
                      <PlaceIcon id={item.id} size={20} />
                    </span>
                    <span className="min-w-0 flex-1">{item.label}</span>
                  </span>
                );
              })}
              <span className="dp-ui my-1 flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-[#7A4A94] px-3 text-[15px] font-extrabold text-white">
                <span aria-hidden="true" className="text-[18px] leading-none">+</span>
                Refer to a doctor
              </span>
              <span className="flex min-h-11 items-center gap-3 rounded-[14px] px-3 dp-ui text-[16px] font-extrabold text-[#3d4a57]">
                <span className="grid h-[38px] w-[38px] place-items-center rounded-xl bg-[#E5E9EE] text-[#1E2D3B]">
                  <RocketIcon />
                </span>
                <span className="flex-1">More</span>
              </span>
            </div>
            <div className="mt-2 min-h-0 flex-1 overflow-y-auto">
              {more.map((link) => {
                const on = link.key === active;
                const body = (
                  <>
                    {link.key === "messages" ? <MessagesIcon size={18} /> : <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${on ? "bg-[#D66829]" : "bg-[#D7DEE6]"}`} />}
                    <span className="min-w-0 flex-1 truncate">{link.label}</span>
                  </>
                );
                const cls = "flex min-h-11 items-center gap-2 rounded-xl px-3 dp-ui text-[14px] font-bold";
                const style = on ? { background: "#E5E9EE", color: "#1E2D3B" } : { color: "#3d4a57" };
                return link.href ? (
                  <Link key={link.key} href={link.href} aria-current={on ? "page" : undefined} className={cls} style={style}>{body}</Link>
                ) : (
                  <span key={link.key} className={cls} style={style}>{body}</span>
                );
              })}
            </div>
          </nav>
          <div className="mt-4 flex items-center gap-2.5 border-t border-[#EFECE7] px-1 pt-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#D66829] dp-ui text-[14px] font-extrabold text-white">JK</span>
            <div className="min-w-0 flex-1">
              <p className="dp-ui truncate text-[13px] font-extrabold leading-tight text-[#15202B]">Dr. Jamie K. (example member)</p>
              <p className="truncate text-[12px] text-[#5b6773]">Example Family Chiropractic · Denver</p>
            </div>
          </div>
        </aside>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <main className="min-h-0 flex-1 px-[18px] pt-4 lg:px-10">
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-white px-3 py-2">
              <p className="dp-ui text-[14px] font-extrabold text-[#15202B]">{title}</p>
              <ExampleBadge />
            </div>
            <div className="mx-auto max-w-3xl">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
