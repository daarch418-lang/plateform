import { getProfile, fullAddress, hasAddress } from "@/lib/settings";
import { PageHero } from "@/components/ui/PageHero";
import { ContactForm } from "./ContactForm";
import { getSiteImages, isUploaded } from "@/lib/siteImages";

export const metadata = { title: "Contact" };

export default async function Contact() {
  const img = await getSiteImages();
  const p = await getProfile();
  const lat = Number(p.mapLat), lon = Number(p.mapLon);
  const hasMap = isFinite(lat) && isFinite(lon) && p.mapLat !== "" && p.mapLon !== "";
  const bbox = hasMap ? [lon - 0.01, lat - 0.006, lon + 0.01, lat + 0.006].join(",") : "";
  const rows = [
    ["Business email", p.email, p.email && `mailto:${p.email}`],
    ["Telephone", p.phone, p.phone && `tel:${p.phone.replace(/[^\d+]/g, "")}`],
    ["Customer support", [p.supportEmail, p.supportPhone].filter(Boolean).join(" · "), p.supportEmail && `mailto:${p.supportEmail}`],
    ["Office address", hasAddress(p) ? fullAddress(p) : "", ""],
    ["Business hours", p.hours, ""],
  ].filter(([, v]) => v) as [string, string, string][];

  return (
    <>
      <PageHero eyebrow="Contact" title="Let's talk about your shipment." intro="Send us a message and our team will reply by email. For existing shipments, include your tracking reference." image={img["contact.hero"]} />
      <section className="container-site py-20 lg:py-28 grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-7"><ContactForm /></div>
        <aside className="lg:col-span-5">
          {rows.length > 0 && (
            <dl className="divide-y divide-ink/10 border-y border-ink/10">
              {rows.map(([k, v, href]) => (
                <div key={k} className="grid grid-cols-3 gap-4 py-5">
                  <dt className="text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">{k}</dt>
                  <dd className="col-span-2 text-[15px]">{href ? <a href={href} className="hover:underline">{v}</a> : v}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-8 bg-paper-grey p-6 text-[14px] leading-relaxed text-ink/70">
            <p className="font-semibold text-ink">Existing clients</p>
            <p className="mt-2">Sign in to your account to raise a support request against a specific shipment, invoice or stored item — it reaches the right team faster.</p>
          </div>
          {hasMap && (
            <div className="mt-8 aspect-[4/3] border border-ink/10">
              <iframe title="Office location map" className="h-full w-full grayscale" loading="lazy" referrerPolicy="no-referrer"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`} />
            </div>
          )}
        </aside>
      </section>
    </>
  );
}
