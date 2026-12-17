"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "./Logo";

type NavService = { slug: string; title: string };

export function SiteHeader({ brand, hours, phone, email, services, signedIn, portalHref }: {
  brand: string; hours: string; phone: string; email: string; services: NavService[]; signedIn: boolean; portalHref: string;
}) {
  const [open, setOpen] = useState(false);
  const [svc, setSvc] = useState(false);
  const pathname = usePathname();
  useEffect(() => { setOpen(false); setSvc(false); }, [pathname]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);

  const links = [
    { href: "/about", label: "About" },
    { href: "/vault", label: "Secure Vault" },
    { href: "/track", label: "Track" },
    { href: "/videos", label: "Media" },
    { href: "/contact", label: "Contact" },
  ];
  const active = (h: string) => pathname === h || pathname.startsWith(h + "/");

  return (
    <header className="sticky top-0 z-50 bg-white">
      <div className="hidden md:block border-b border-ink/10">
        <div className="container-site flex h-9 items-center justify-between text-[11px] font-medium text-ink/70">
          <span>{hours || "Global Logistics · Secure Storage · Trusted Delivery"}</span>
          <div className="flex items-center gap-5">
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hidden lg:inline hover:text-ink">{phone}</a>}
            {email && <a href={`mailto:${email}`} className="hidden lg:inline hover:text-ink">{email}</a>}
            <Link href="/track" className="hover:text-ink">Track a shipment</Link>
            <Link href={signedIn ? portalHref : "/login"} className="hover:text-ink">{signedIn ? "My account" : "Client login"}</Link>
          </div>
        </div>
      </div>
      <div className="border-b border-ink/10">
        <div className="container-site flex h-[68px] items-center justify-between gap-6">
          <Logo name={brand} />
          <nav className="hidden lg:flex items-center gap-8 text-[12px] font-semibold uppercase tracking-[0.06em]" aria-label="Main">
            <Link href="/" className={pathname === "/" ? "text-ink" : "text-ink/70 hover:text-ink"}>Home</Link>
            <div className="relative" onMouseEnter={() => setSvc(true)} onMouseLeave={() => setSvc(false)}>
              <button className={`flex items-center gap-1 ${active("/services") ? "text-ink" : "text-ink/70 hover:text-ink"}`} aria-expanded={svc} onClick={() => setSvc((v) => !v)}>
                Services <span aria-hidden className="text-[9px]">▾</span>
              </button>
              <AnimatePresence>
                {svc && (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.15 }}
                    className="absolute left-1/2 top-full -translate-x-1/2 pt-5">
                    <div className="w-[520px] grid grid-cols-2 bg-white border border-ink/10 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.25)]">
                      {services.map((s) => (
                        <Link key={s.slug} href={`/services/${s.slug}`} className="px-5 py-3.5 text-[13px] normal-case tracking-normal font-medium text-ink/80 hover:bg-brand-yellow hover:text-ink border-b border-ink/5">
                          {s.title}
                        </Link>
                      ))}
                      <Link href="/services" className="col-span-2 px-5 py-3.5 bg-ink text-white text-[11px] hover:bg-brand-yellow hover:text-ink">All services →</Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={active(l.href) ? "text-ink" : "text-ink/70 hover:text-ink"}>{l.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/quote" className="btn-yellow btn-sm hidden sm:inline-flex">Get a Quote</Link>
            <button className="lg:hidden flex h-10 w-10 items-center justify-center" onClick={() => setOpen(true)} aria-label="Open menu">
              <span className="block w-6 space-y-1.5"><span className="block h-[2px] bg-ink" /><span className="block h-[2px] bg-ink" /><span className="block h-[2px] w-4 bg-ink" /></span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[60] bg-ink text-white lg:hidden overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="container-site flex h-[68px] items-center justify-between">
              <Logo name={brand} dark />
              <button onClick={() => setOpen(false)} className="h-10 w-10 text-2xl" aria-label="Close menu">×</button>
            </div>
            <nav className="container-site pt-6 pb-12" aria-label="Mobile">
              {[{ href: "/", label: "Home" }, { href: "/services", label: "Services" }, ...links].map((l, i) => (
                <motion.div key={l.href} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }}>
                  <Link href={l.href} className="block border-b border-white/10 py-4 text-[28px] font-semibold tracking-tight hover:text-brand-yellow">{l.label}</Link>
                </motion.div>
              ))}
              <div className="mt-8 grid gap-3">
                <Link href="/quote" className="btn-yellow">Get a Quote</Link>
                <Link href={signedIn ? portalHref : "/login"} className="btn-outline text-white">{signedIn ? "My account" : "Client login"}</Link>
              </div>
              {(phone || email) && (
                <div className="mt-8 space-y-2 text-[15px] text-white/70">
                  {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="block hover:text-brand-yellow">{phone}</a>}
                  {email && <a href={`mailto:${email}`} className="block hover:text-brand-yellow">{email}</a>}
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
