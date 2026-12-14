import Image from "next/image";
import Link from "next/link";
import { SERVICES } from "@/lib/content";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { getSiteImages, isUploaded } from "@/lib/siteImages";
import { Icon } from "@/components/ui/Icons";

export const metadata = { title: "Shipping Services" };

export default async function Services() {
  const img = await getSiteImages();
  return (
    <>
      <PageHero eyebrow="Shipping services" title="Every mode. One accountable partner." intro="Sea, air and road freight, forwarding, customs coordination and delivery — booked, tracked and documented in one account." image={img["services.hero"]} />
      <section className="container-site py-20 lg:py-28">
        <div className="grid gap-px bg-ink/10 border border-ink/10 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, i) => (
            <Reveal key={s.slug} delay={(i % 3) * 0.05} className="bg-white">
              <Link href={`/services/${s.slug}`} className="group block h-full">
                <div className="relative aspect-[16/10] overflow-hidden"><Image src={img[`service.${s.slug}`] ?? s.image} unoptimized={isUploaded(img[`service.${s.slug}`] ?? "")} alt="" fill sizes="(max-width:640px) 100vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute left-0 bottom-0 grid h-14 w-14 place-items-center bg-brand-yellow text-ink"><Icon name={s.icon} size={30} accent={false} /></span>
                </div>
                <div className="p-7">
                  <span className="text-[12px] text-mute">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="mt-2 text-[22px] font-medium tracking-tight group-hover:underline underline-offset-4">{s.title}</h2>
                  <p className="mt-3 text-[14px] leading-relaxed text-ink/65">{s.short}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
