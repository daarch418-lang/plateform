"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/site/Logo";
import { Icon, type IconName } from "@/components/ui/Icons";

export type NavItem = { href: string; label: string; group?: string; badge?: number };

const NAV_ICONS: Record<string, IconName> = {
  "/portal": "home", "/portal/shipments": "ship", "/portal/bookings": "booking", "/portal/quotes": "quote", "/portal/vault": "vault",
  "/portal/invoices": "invoice", "/portal/documents": "document", "/portal/support": "support", "/portal/profile": "user",
  "/admin": "chart", "/admin/shipments": "ship", "/admin/bookings": "booking", "/admin/quotes": "quote", "/admin/customers": "users",
  "/admin/vault": "vault", "/admin/vault/reservations": "calendar", "/admin/vault/access": "access", "/admin/invoices": "invoice",
  "/admin/reports": "chart", "/admin/support": "support", "/admin/content": "settings", "/admin/media": "media",
  "/admin/announcements": "megaphone", "/admin/employees": "users", "/admin/security": "shield", "/admin/audit": "log",
};

export function DashShell({ brand, area, nav, userName, roleLabel, unread, notificationsHref, logoutAction, children }: {
  brand: string; area: string; nav: NavItem[]; userName: string; roleLabel: string; unread: number; notificationsHref: string;
  logoutAction: () => Promise<void>; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const root = nav[0]?.href;
  const isActive = (h: string) => (h === root ? path === h : path === h || path.startsWith(h + "/"));
  const groups = [...new Set(nav.map((n) => n.group ?? ""))];

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href={root ?? "/"} className="flex items-center gap-2.5 px-6 h-16 border-b border-white/10">
        <LogoMark className="h-6 w-6 text-white" />
        <span className="text-[14px] font-bold tracking-tight leading-tight">{brand.split(" ")[0]}<span className="block text-[10px] font-medium uppercase tracking-[0.1em] text-white/50">{area}</span></span>
      </Link>
      <nav className="flex-1 overflow-y-auto py-3 dash-scroll" aria-label={area}>
        {groups.map((g) => (
          <div key={g} className="mb-3">
            {g && <p className="px-6 pb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35">{g}</p>}
            {nav.filter((n) => (n.group ?? "") === g).map((n) => (
              <Link key={n.href} href={n.href} className={`flex items-center justify-between px-6 py-2 text-[14px] transition-colors ${isActive(n.href) ? "bg-brand-yellow text-ink font-semibold" : "text-white/70 hover:text-white hover:bg-white/5"}`}>
                <span className="flex items-center gap-3">{NAV_ICONS[n.href] && <Icon name={NAV_ICONS[n.href]} size={20} accent={false} />}{n.label}</span>
                {!!n.badge && <span className={`min-w-5 px-1.5 text-center text-[11px] font-semibold ${isActive(n.href) ? "bg-ink text-white" : "bg-brand-yellow text-ink"}`}>{n.badge}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 px-6 py-4">
        <p className="text-[14px] font-semibold truncate">{userName}</p>
        <p className="text-[12px] text-white/50">{roleLabel}</p>
        <div className="mt-3 flex gap-4 text-[12px]">
          <Link href="/account/security" className="text-white/70 hover:text-white underline-offset-4 hover:underline">Security</Link>
          <form action={logoutAction}><button className="text-white/70 hover:text-white underline-offset-4 hover:underline">Sign out</button></form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper-grey lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block sticky top-0 h-screen bg-ink text-white">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-ink/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-ink text-white">{sidebar}</aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-ink/10 bg-white px-5 sm:px-8">
          <button className="lg:hidden flex items-center gap-2 text-[13px] font-semibold" onClick={() => setOpen(true)} aria-label="Open menu">
            <span className="block w-5 space-y-1"><span className="block h-[2px] bg-ink" /><span className="block h-[2px] bg-ink" /><span className="block h-[2px] bg-ink" /></span>Menu
          </button>
          <span className="hidden lg:block text-[12px] text-mute">{area}</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hidden sm:block text-[12px] text-mute hover:text-ink">View website</Link>
            <Link href={notificationsHref} className="relative text-[13px] font-semibold" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
              Notifications{unread > 0 && <span className="ml-2 bg-brand-yellow px-1.5 py-0.5 text-[11px]">{unread}</span>}
            </Link>
          </div>
        </header>
        <main id="main" className="px-5 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
