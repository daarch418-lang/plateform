import Link from "next/link";
import { LogoMark } from "./Logo";
import type { Profile } from "@/lib/settings";
import { fullAddress } from "@/lib/settings";
import { SERVICES } from "@/lib/content";

export function SiteFooter({ p }: { p: Profile }) {
  const year = new Date().getFullYear();
  const address = p.addressLine1 ? fullAddress(p) : "";
  const ids = [p.usdotNumber && `USDOT ${p.usdotNumber}`, p.mcNumber && `MC ${p.mcNumber}`, p.fmcOtiNumber && `FMC OTI ${p.fmcOtiNumber}`].filter(Boolean);
  return (
    <footer className="bg-ink text-white">
      <div className="container-site py-16 lg:py-20 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-2.5"><LogoMark className="h-8 w-8 text-white" /><span className="text-[22px] font-bold tracking-tight">{p.brandName}</span></div>
          {p.tagline && <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/60">{p.tagline}</p>}
          <div className="mt-8 flex gap-3">
            <Link href="/quote" className="btn-yellow btn-sm">Get a Quote</Link>
            <Link href="/track" className="btn-outline btn-sm text-white">Track</Link>
          </div>
        </div>
        <div className="lg:col-span-3">
          <h3 className="eyebrow-light mb-5">Services</h3>
          <ul className="space-y-2.5 text-[14px] text-white/70">
            {SERVICES.slice(0, 6).map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`} className="hover:text-brand-yellow">{s.title}</Link></li>)}
            <li><Link href="/vault" className="hover:text-brand-yellow">Secure Vault Storage</Link></li>
          </ul>
        </div>
        <div className="lg:col-span-2">
          <h3 className="eyebrow-light mb-5">Company</h3>
          <ul className="space-y-2.5 text-[14px] text-white/70">
            {[["About", "/about"], ["Media", "/videos"], ["Contact", "/contact"], ["Client login", "/login"], ["Open an account", "/register"], ["Privacy", "/legal/privacy"], ["Terms", "/legal/terms"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="hover:text-brand-yellow">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-3">
          <h3 className="eyebrow-light mb-5">Contact</h3>
          <ul className="space-y-2.5 text-[14px] text-white/70">
            {address && <li>{address}</li>}
            {p.phone && <li><a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="hover:text-brand-yellow">{p.phone}</a></li>}
            {p.email && <li><a href={`mailto:${p.email}`} className="hover:text-brand-yellow">{p.email}</a></li>}
            {p.hours && <li>{p.hours}</li>}
            {!address && !p.phone && !p.email && <li><Link href="/contact" className="hover:text-brand-yellow">Send us a message →</Link></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-3 py-6 text-[12px] text-white/40 md:flex-row md:items-center md:justify-between">
          <span>© {year} {p.legalName || p.brandName}. All rights reserved.</span>
          {ids.length > 0 && <span>{ids.join(" · ")}</span>}
          <div className="flex gap-5">
            {p.linkedin && <a href={p.linkedin} rel="noopener noreferrer" target="_blank" className="hover:text-white">LinkedIn</a>}
            {p.instagram && <a href={p.instagram} rel="noopener noreferrer" target="_blank" className="hover:text-white">Instagram</a>}
            {p.x && <a href={p.x} rel="noopener noreferrer" target="_blank" className="hover:text-white">X</a>}
          </div>
        </div>
      </div>
    </footer>
  );
}
