"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, ChevronDown, User } from "lucide-react";
import RegionSwitcher from "./RegionSwitcher";
import { CartButton } from "@/components/store/CartButton";
import NotificationBell from "./NotificationBell";
import { createClient } from "@/lib/supabase";
import { buildMenus, COMPANY_ITEMS, QUIZ_LINK, type NavMenu } from "./nav-config";

type SessionUser = { id: string };

const JOIN_HREF = "/get-started?source=nav_join";
const JOIN_MENU_HREF = "/get-started?source=nav_dropdown";

export default function Navbar({
  joinCtaLabel,
  joinMenuLabel,
}: {
  joinCtaLabel: string;
  joinMenuLabel: string;
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<{ id: NavMenu["id"]; path: string } | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setUser(data.user ? { id: data.user.id } : null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { id: session.user.id } : null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (menuPath && menuPath !== pathname) setMenuPath(null);
  if (openMenu && openMenu.path !== pathname) setOpenMenu(null);
  const mobileMenuOpen = menuPath === pathname;
  const openId = openMenu && openMenu.path === pathname ? openMenu.id : null;

  useEffect(() => {
    if (!openId) return;
    const onPointer = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setOpenMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [openId]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const root = menuRef.current;
    const focusable = () =>
      Array.from(root?.querySelectorAll<HTMLElement>("a, button, input, [tabindex]:not([tabindex='-1'])") || []);
    const nodes = focusable();
    nodes[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuPath(null);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileMenuOpen]);

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.replace("/");
  };

  const isDirectoryPage = pathname === "/directory";
  const linkClass = "inline-flex min-h-11 items-center whitespace-nowrap text-sm font-bold text-gray-300 hover:text-white";
  const menus = buildMenus(joinMenuLabel, JOIN_MENU_HREF);
  const joinButtonClass =
    "inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full border-2 border-white/80 bg-transparent px-3 text-sm font-bold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <>
      <header
        className={`nc-bleed-bar nc-site-header fixed top-0 left-0 right-0 z-[100] transition-all duration-300 ${
          isDirectoryPage ? "hidden lg:block" : ""
        } ${isScrolled ? "border-b border-white/10 bg-neuro-navy/95 shadow-xl backdrop-blur-md" : "bg-neuro-navy"}`}
      >
        <div className={`nc-safe-inline nc-safe-top mx-auto flex max-w-7xl items-center justify-between gap-3 md:nc-pad-8 ${isScrolled ? "nc-py-3" : "nc-py-4"}`}>
          <Link href="/" className="flex min-h-11 items-center gap-3">
            <Image src="/logo-white.png" alt="" width={40} height={40} className="object-contain" priority />
            <span className="font-heading text-xl font-black tracking-tight text-white">
              NEURO<span className="text-neuro-orange-light">CHIRO</span>
            </span>
          </Link>

          <nav ref={navRef} className="hidden items-center xl:flex" aria-label="Primary">
            {menus.map((menu) => {
              const open = openId === menu.id;
              return (
                <div key={menu.id} className="relative">
                  <button
                    type="button"
                    className={`${linkClass} gap-1 px-1.5`}
                    aria-expanded={open}
                    aria-controls={`${menu.id}-menu`}
                    onClick={() => setOpenMenu(open ? null : { id: menu.id, path: pathname })}
                  >
                    {menu.label}
                    <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                  {open && (
                    <div
                      id={`${menu.id}-menu`}
                      className="absolute left-0 top-full z-[120] mt-2 w-80 rounded-2xl border border-gray-100 bg-white p-2 shadow-2xl"
                    >
                      {menu.items.map((link, index) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="flex min-h-11 flex-col justify-center rounded-xl px-3 py-2 hover:bg-gray-50"
                          onClick={() => setOpenMenu(null)}
                        >
                          <span className={`text-sm font-bold ${index === 0 ? "text-neuro-orange-ink" : "text-neuro-navy"}`}>{link.name}</span>
                          {link.desc && <span className="mt-0.5 text-xs leading-snug text-gray-600">{link.desc}</span>}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <Link href={QUIZ_LINK.href} className={`${linkClass} px-1.5 ${pathname === "/quiz" ? "text-white" : ""}`}>
              {QUIZ_LINK.name}
            </Link>
          </nav>

          <div className="hidden items-center gap-1 xl:flex">
            <CartButton />
            <RegionSwitcher />
            {user ? (
              <>
                <Link href="/dashboard" className="inline-flex min-h-11 items-center px-1.5 text-sm font-bold text-white hover:text-neuro-orange-light">
                  Dashboard
                </Link>
                <NotificationBell />
                <button type="button" onClick={signOut} className="inline-flex min-h-11 items-center px-1.5 text-sm font-bold text-white">
                  Sign out
                </button>
              </>
            ) : (
              <Link href="/login" className="inline-flex min-h-11 items-center px-1.5 text-sm font-bold text-white">
                Log in
              </Link>
            )}
            <Link href={JOIN_HREF} className={joinButtonClass}>
              {joinCtaLabel}
            </Link>
            <Link href="/directory" className="inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-neuro-orange-ink px-3 text-sm font-bold text-white">
              Find a doctor
            </Link>
          </div>

          <div className="flex items-center xl:hidden">
            <CartButton />
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="site-menu"
              className="relative z-10 flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-white"
              onClick={() => setMenuPath(pathname)}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            ref={menuRef}
            id="site-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="nc-mobile-drawer fixed inset-0 z-[300] flex flex-col bg-neuro-navy text-white"
          >
            <div className="nc-safe-inline nc-safe-top nc-py-4 flex items-center justify-between border-b border-white/10">
              <Link href="/" className="flex items-center gap-3">
                <Image src="/logo-white.png" alt="" width={32} height={32} className="object-contain" />
                <span className="font-heading text-xl font-black tracking-tight">
                  NEURO<span className="text-neuro-orange-light">CHIRO</span>
                </span>
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuPath(null)}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/10"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="nc-safe-inline nc-pad-6 flex-1 space-y-5 overflow-y-auto pb-2 pt-5">
              {menus.map((menu, menuIndex) => (
                <div key={menu.id}>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-300">{menu.mobileHeading}</p>
                  <div className="mt-2">
                    {menuIndex === 0 && (
                      <Link href={QUIZ_LINK.href} className="flex min-h-11 items-center text-base font-bold text-white">
                        {QUIZ_LINK.name}
                      </Link>
                    )}
                    {menu.items.map((link, index) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={`flex min-h-11 items-center text-base font-bold ${
                          menuIndex === 0 || index === 0 ? "text-white" : "text-gray-300"
                        }`}
                      >
                        {link.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-gray-300">NeuroChiro</p>
                <div className="mt-2">
                  {COMPANY_ITEMS.map((link) => (
                    <Link key={link.href} href={link.href} className="flex min-h-11 items-center text-base font-bold text-gray-300">
                      {link.name}
                    </Link>
                  ))}
                </div>
              </div>
              <div aria-hidden className="pointer-events-none sticky bottom-0 -mt-4 h-8 bg-gradient-to-t from-neuro-navy to-transparent" />
            </div>

            <div className="space-y-2 border-t border-white/10">
              <div className="nc-safe-inline nc-safe-bottom nc-pad-b-4 space-y-2 py-4">
              <div className="flex items-center gap-2">
                <RegionSwitcher labeled />
                {user ? (
                  <>
                    <Link href="/dashboard" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-white/10 text-sm font-bold">
                      Dashboard
                    </Link>
                    <button type="button" onClick={signOut} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-white/10 text-sm font-bold">
                      Sign out
                    </button>
                  </>
                ) : (
                  <Link href="/login" className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 text-sm font-bold">
                    <User className="h-5 w-5" aria-hidden /> Log in
                  </Link>
                )}
              </div>
              <div className="flex gap-2">
                <Link
                  href={JOIN_HREF}
                  className="flex min-h-11 flex-1 items-center justify-center rounded-xl border-2 border-white px-2 text-sm font-bold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {joinCtaLabel}
                </Link>
                <Link href="/directory" className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-neuro-orange-ink px-2 text-sm font-bold text-white">
                  Find a doctor
                </Link>
              </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
