import Image from "next/image";
import Link from "next/link";
import { getAbout, getProfile } from "@/lib/settings";
import { videosFor } from "@/lib/videos";
import { PageHero, SectionHead } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { getSiteImages, isUploaded } from "@/lib/siteImages";

export const metadata = { title: "About Us" };

export default async function About() {
  const img = await getSiteImages();
  const [p, a, missionVideos] = await Promise.all([getProfile(), getAbout(), videosFor(["MISSION"])]);
  return (
    <>
      <PageHero eyebrow="About us" title={`${p.brandName}: logistics you can see into`} intro={p.tagline} image={img["about.hero"]} />

      {a.background && (
        <section className="container-site py-20 lg:py-28 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4"><span className="eyebrow">Company background</span></div>
          <div className="lg:col-span-8 prose-site">{a.background.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>
        </section>
      )}

      <section className={`container-site ${a.background ? "pb-20 lg:pb-28" : "py-20 lg:py-28"}`}>
        <div className="grid gap-px bg-ink/10 border border-ink/10 md:grid-cols-3">
          {[["Mission", a.mission], ["Vision", a.vision], ["Operational philosophy", a.philosophy]].filter(([, t]) => t).map(([h, t], i) => (
            <Reveal key={h} delay={i * 0.05} className={`p-8 lg:p-10 ${i === 0 ? "bg-ink text-white" : i === 1 ? "bg-brand-yellow" : "bg-white"}`}>
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] opacity-70">{h}</h2>
              <p className="mt-6 text-[20px] leading-snug font-medium">{t}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {missionVideos[0] && (
        <section className="container-site pb-20 lg:pb-28"><VideoPlayer video={missionVideos[0]} aspect="aspect-[21/9]" /></section>
      )}

      {a.capabilities.length > 0 && (
        <section className="bg-paper-grey py-20 lg:py-28">
          <div className="container-site grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHead eyebrow="Logistics capabilities" title="What We Do" />
              <div className="relative aspect-[4/3]"><Image src={img["about.feature"]} unoptimized={isUploaded(img["about.feature"])} alt="Warehouse aisle with racked pallets" fill sizes="40vw" className="object-cover" /></div>
            </div>
            <ul className="lg:col-span-7 lg:pt-28 divide-y divide-ink/10 border-y border-ink/10">
              {a.capabilities.map((c, i) => (
                <li key={c} className="flex gap-6 py-5 text-[17px]"><span className="text-[13px] text-mute pt-1">{String(i + 1).padStart(2, "0")}</span>{c}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {a.securityCommitments && (
        <section className="bg-ink text-white py-20 lg:py-28">
          <div className="container-site grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4"><span className="eyebrow-light">Security commitments</span></div>
            <div className="lg:col-span-8 space-y-5 text-[16px] leading-relaxed text-white/75">{a.securityCommitments.split(/\n+/).map((l, i) => <p key={i}>{l}</p>)}</div>
          </div>
        </section>
      )}

      {a.team.length > 0 && (
        <section className="container-site py-20 lg:py-28">
          <SectionHead eyebrow="Management" title="Leadership Team" />
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {a.team.map((m) => (
              <div key={m.name}>
                <div className="relative aspect-[4/5] bg-paper-grey">{m.photo && <Image src={m.photo} alt={m.name} fill sizes="25vw" className="object-cover grayscale" />}</div>
                <p className="mt-4 text-[17px] font-semibold">{m.name}</p>
                <p className="text-[13px] text-mute">{m.title}</p>
                {m.bio && <p className="mt-3 text-[14px] text-ink/70">{m.bio}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {a.history.length > 0 && (
        <section className="bg-paper-grey py-20 lg:py-28">
          <div className="container-site">
            <SectionHead eyebrow="Company history" title="Our Journey" />
            <ol className="grid gap-px bg-ink/10 md:grid-cols-3">
              {a.history.map((h) => (
                <li key={h.year + h.text} className="bg-paper-grey p-8"><p className="text-[40px] font-medium tracking-tight">{h.year}</p><p className="mt-3 text-[15px] text-ink/70">{h.text}</p></li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="container-site py-16 flex flex-wrap items-center justify-between gap-6 border-t border-ink/10">
        <p className="text-[22px] font-medium">Talk to our team about your next shipment.</p>
        <div className="flex gap-3"><Link href="/quote" className="btn-yellow">Get a Quote</Link><Link href="/contact" className="btn-outline-dark">Contact</Link></div>
      </section>
    </>
  );
}
