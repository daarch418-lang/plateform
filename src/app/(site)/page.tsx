import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { getAbout, getProfile, fullAddress } from "@/lib/settings";
import { SERVICES } from "@/lib/content";
import { videosFor } from "@/lib/videos";
import { HeroVideo } from "@/components/ui/HeroVideo";
import { Reveal } from "@/components/ui/Reveal";
import { BigMarquee, Ticker } from "@/components/ui/Marquee";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { RouteSimulation } from "@/components/ui/RouteSimulation";
import { SectionHead } from "@/components/ui/PageHero";
import { Icon, type IconName } from "@/components/ui/Icons";
import { getSiteImages, isUploaded } from "@/lib/siteImages";

export const revalidate = 300;

export default async function Home() {
  const img = await getSiteImages();
  const [p, about, videos, testimonials, announcements] = await Promise.all([
    getProfile(),
    getAbout(),
    videosFor(["HOME_INTRO", "OPERATIONS", "PORT", "WAREHOUSE"]),
    db.testimonial.findMany({ where: { published: true, consentOnFile: true }, orderBy: { createdAt: "desc" }, take: 3 }).catch(() => []),
    db.announcement.findMany({ where: { published: true, audience: "PUBLIC" }, orderBy: { publishedAt: "desc" }, take: 2 }).catch(() => []),
  ]);
  const intro = videos.find((v) => v.placement === "HOME_INTRO");
  const ops = videos.filter((v) => v.placement !== "HOME_INTRO").slice(0, 3);
  const heroBg = videos.find((v) => v.placement === "PORT");

  // Key figures entered by the company in Admin → Content; service facts until then.
  const tiles: { icon: IconName; value: string; label: string }[] = about.figures.length
    ? about.figures.slice(0, 2).map((f, i) => ({ icon: (i ? "globe" : "chart") as IconName, ...f }))
    : [
        { icon: "milestones", value: "9", label: "Recorded milestones on every shipment" },
        { icon: "clock", value: "24/7", label: "Online tracking, documents and invoices" },
      ];
  const capabilities: { icon: IconName; title: string; text: string; href: string }[] = [
    { icon: "ship", title: "Ocean freight", text: "FCL and LCL on major trade lanes", href: "/services/sea-freight" },
    { icon: "plane", title: "Air freight", text: "Priority and consolidated air cargo", href: "/services/air-freight" },
    { icon: "truck", title: "Road freight", text: "FTL and LTL across the continental US", href: "/services/road-transportation" },
    { icon: "vault", title: "Secure vault", text: "Recorded storage with approved access", href: "/vault" },
  ];

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="grid lg:grid-cols-12 bg-ink">
        <div className="relative lg:col-span-8 min-h-[520px] lg:min-h-[calc(100vh-105px)] max-h-[860px] overflow-hidden">
          <HeroVideo src={heroBg?.src} poster={img["home.hero"]} alt="Container cranes working a vessel at a port terminal" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-ink/10" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-14">
            <Reveal>
              <h1 className="text-display-xl font-medium text-white max-w-[12ch]">From Shipment to Destination</h1>
            </Reveal>
          </div>
        </div>
        <div className="lg:col-span-4 bg-ink text-white flex flex-col p-6 sm:p-10 lg:p-12">
          <span className="eyebrow-light">Global logistics, designed around you</span>
          <p className="mt-6 text-[clamp(1.75rem,2.6vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.02em]">
            Global Logistics.<br />Secure Storage.<br />Trusted Delivery.
          </p>
          <div className="relative mt-10 aspect-[16/10] w-full max-w-[340px] overflow-hidden [clip-path:polygon(18%_0,100%_0,82%_100%,0_100%)]">
            <Image src={img["home.heroPanel"]} unoptimized={isUploaded(img["home.heroPanel"])} alt="Overhead view of shipping containers and a crane" fill sizes="340px" className="object-cover" />
          </div>
          <p className="mt-10 text-[14px] leading-relaxed text-white/65">
            Ocean, air and road freight with customs coordination and secure storage — managed through one account, with every milestone recorded and every document in one place.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link href="/quote" className="btn-yellow">Get a Quote</Link>
            <Link href="/track" className="btn-outline text-white">Track Shipment</Link>
          </div>
          <form action="/track" className="mt-6 flex border border-white/20" role="search">
            <label htmlFor="hero-ref" className="sr-only">Tracking reference</label>
            <input id="hero-ref" name="ref" placeholder="Enter tracking reference" className="min-w-0 flex-1 bg-transparent px-4 h-12 text-[14px] placeholder:text-white/40 focus:outline-none" />
            <button className="px-5 text-[12px] font-semibold uppercase tracking-wider bg-white text-ink hover:bg-brand-yellow">Track</button>
          </form>
        </div>
      </section>

      <Ticker items={["Sea Freight", "Air Freight", "Road Transportation", "Customs Clearance", "Secure Vault Storage", "Door-to-Door", "Freight Forwarding"]} />

      {/* ───────── Introduction ───────── */}
      <section className="container-site py-20 lg:py-32">
        <div className="mx-auto max-w-[1060px]">
          <Reveal>
            <span className="eyebrow">End-to-end logistics</span>
            <h2 className="mt-5 text-display-md font-medium max-w-2xl">Connecting Markets Through Smarter Logistics</h2>
          </Reveal>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <Reveal delay={0.05}><p className="text-[16px] leading-relaxed text-ink/80">From freight forwarding and warehousing to customs coordination and final-mile delivery, {p.brandName} manages every stage of the journey.</p></Reveal>
            <Reveal delay={0.1}><p className="text-[14px] leading-relaxed text-mute">Each shipment receives a tracking reference, a documented milestone history and a named contact. Quotations are written, invoices are itemised, and stored goods are logged on intake, movement and release.</p></Reveal>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-12">
            <Reveal className="md:col-span-6 relative aspect-square overflow-hidden">
              <Image src={img["home.introLarge"]} unoptimized={isUploaded(img["home.introLarge"])} alt="Semi-truck with trailer on an interstate highway" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
              <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
              <span className="absolute left-6 bottom-6 right-6 flex items-center gap-3 text-white">
                <span className="grid h-11 w-11 place-items-center bg-brand-yellow text-ink"><Icon name="truck" size={26} accent={false} /></span>
                <span className="text-[15px] font-medium leading-snug">Collection to signature, <br className="hidden sm:block" />on every mode</span>
              </span>
            </Reveal>
            <div className="md:col-span-6 grid grid-cols-2 gap-4">
              <Reveal className="aspect-square bg-ink text-white p-5 sm:p-6 flex flex-col justify-between">
                <Icon name={tiles[0].icon} size={34} />
                <div>
                  <p className="text-[clamp(2.25rem,4vw,3.25rem)] font-medium tracking-[-0.03em] leading-none">{tiles[0].value}</p>
                  <p className="mt-3 text-[13px] leading-snug text-white/70 max-w-[20ch]">{tiles[0].label}</p>
                </div>
              </Reveal>
              <Reveal delay={0.05} className="relative aspect-square overflow-hidden"><Image src={img["home.introSmall"]} unoptimized={isUploaded(img["home.introSmall"])} alt="Container ship alongside at a port" fill sizes="25vw" className="object-cover" /></Reveal>
              <Reveal delay={0.1} className="relative aspect-square overflow-hidden"><Image src="/media/img/air-hold.jpg" alt="Palletised cargo in an aircraft hold" fill sizes="25vw" className="object-cover" /></Reveal>
              <Reveal delay={0.15} className="aspect-square bg-brand-yellow text-ink p-5 sm:p-6 flex flex-col justify-between">
                <Icon name={tiles[1].icon} size={34} accent={false} />
                <div>
                  <p className="text-[clamp(2.25rem,4vw,3.25rem)] font-medium tracking-[-0.03em] leading-none">{tiles[1].value}</p>
                  <p className="mt-3 text-[13px] leading-snug text-ink/75 max-w-[20ch]">{tiles[1].label}</p>
                </div>
              </Reveal>
            </div>
          </div>
          <div className="mt-4 grid gap-px bg-ink/10 sm:grid-cols-2 lg:grid-cols-4 border border-ink/10">
            {capabilities.map((c, i) => (
              <Reveal key={c.title} delay={0.05 * i} className="bg-white">
                <Link href={c.href} className="group flex h-full items-start gap-4 p-6 transition-colors hover:bg-paper-grey">
                  <span className="grid h-12 w-12 shrink-0 place-items-center bg-brand-yellow text-ink transition-colors group-hover:bg-ink group-hover:text-brand-yellow"><Icon name={c.icon} size={26} /></span>
                  <span>
                    <span className="block text-[16px] font-semibold">{c.title}</span>
                    <span className="mt-1 block text-[13px] text-mute">{c.text}</span>
                    <span className="mt-3 block text-[11px] font-semibold uppercase tracking-wider text-ink/60 group-hover:text-ink">Learn more →</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <BigMarquee words={["moving business forward", "from shipment to destination"]} />

      {/* ───────── Services ───────── */}
      <section className="bg-paper-grey pt-20 lg:pt-28">
        <div className="container-site">
          <SectionHead eyebrow="Our services" title="Flexible Solutions Tailored To Your Shipping Needs" aside={<>From global freight forwarding to last-mile delivery and secure storage. <Link href="/services" className="btn-ghost">All services →</Link></>} />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4">
          {[SERVICES[0], SERVICES[1], SERVICES[2]].map((s, i) => (
            <Link key={s.slug} href={`/services/${s.slug}`} className={`group relative block aspect-[3/4] overflow-hidden ${i === 1 ? "bg-brand-yellow" : "bg-ink"}`}>
              {i !== 1 && <Image src={img[`service.${s.slug}`] ?? s.image} unoptimized={isUploaded(img[`service.${s.slug}`] ?? "")} alt="" fill sizes="(max-width:640px) 100vw, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
              {i !== 1 && <span className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />}
              <span className={`absolute left-6 top-6 flex items-center gap-3 text-[15px] font-semibold ${i === 1 ? "text-ink" : "text-white"}`}><Icon name={s.icon} size={32} accent={i !== 1} />0{i + 1}</span>
              <div className={`absolute inset-x-6 ${i === 1 ? "top-16" : "bottom-6"} ${i === 1 ? "text-ink" : "text-white"}`}>
                <h3 className="text-[24px] font-medium tracking-tight">{s.title}</h3>
                {i === 1 && <p className="mt-3 text-[14px] leading-relaxed text-ink/75 max-w-[28ch]">{s.short}</p>}
                {i === 1 && <span className="mt-6 inline-block text-[12px] font-semibold uppercase tracking-wider">Learn more →</span>}
              </div>
            </Link>
          ))}
          <Link href="/vault" className="group relative block aspect-[3/4] overflow-hidden bg-ink">
            <Image src={img["home.vaultCard"]} unoptimized={isUploaded(img["home.vaultCard"])} alt="" fill sizes="25vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
            <span className="absolute left-6 top-6 flex items-center gap-3 text-[15px] font-semibold text-white"><Icon name="vault" size={32} />04</span>
            <h3 className="absolute inset-x-6 bottom-6 text-[24px] font-medium tracking-tight text-white">Warehousing &amp; Secure Vault</h3>
          </Link>
        </div>
      </section>

      {/* ───────── Simulation ───────── */}
      <section className="container-site py-20 lg:py-28">
        <SectionHead eyebrow="How your cargo moves" title="Follow a Shipment From Collection to Signature" aside="Every shipment moves through the same recorded milestones — from collection at origin to a signed proof of delivery at the door. Choose a mode to follow the journey." />
        <Reveal><RouteSimulation /></Reveal>
      </section>

      {/* ───────── Coverage ───────── */}
      {about.coverage.length > 0 && (
        <section className="bg-ink text-white py-20 lg:py-28 overflow-hidden">
          <div className="container-site grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="eyebrow-light">Global coverage</span>
              <h2 className="mt-5 text-display-md font-medium">Trade Lanes We Coordinate</h2>
              <p className="mt-6 text-[15px] leading-relaxed text-white/60 max-w-md">US-based operations with sea, air and road connections across major trade lanes. Tell us your origin and destination and we will confirm routing in a written quotation.</p>
              <Link href="/quote" className="btn-yellow mt-8">Request a quote</Link>
              <div className="relative mt-10 aspect-[4/3] overflow-hidden"><Image src="/media/img/port-industrial.jpg" alt="Container terminal with ship-to-shore cranes" fill sizes="(max-width:1024px) 100vw, 40vw" className="object-cover" /></div>
            </div>
            <ul className="lg:col-span-7 divide-y divide-white/10 border-y border-white/10">
              {about.coverage.map((c, i) => (
                <Reveal key={c.region} delay={i * 0.05}>
                  <li className="grid grid-cols-12 gap-4 py-6">
                    <span className="col-span-2 flex items-start gap-2 text-[13px] text-white/40"><Icon name="globe" size={22} className="text-white/80" />0{i + 1}</span>
                    <span className="col-span-10 sm:col-span-4 text-[20px] font-medium">{c.region}</span>
                    <span className="col-span-10 col-start-3 sm:col-span-6 text-[14px] text-white/60">{c.lanes}</span>
                  </li>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ───────── Video ───────── */}
      {(intro || ops.length > 0) && (
        <section className="container-site py-20 lg:py-28">
          <SectionHead eyebrow="Inside our operations" title="See the Work Behind Every Delivery" aside={<Link href="/videos" className="btn-ghost">All videos →</Link>} />
          {intro && <Reveal><VideoPlayer video={intro} aspect="aspect-[16/9] lg:aspect-[21/9]" /></Reveal>}
          {ops.length > 0 && (
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {ops.map((v, i) => <Reveal key={v.id} delay={i * 0.05}><VideoPlayer video={v} /></Reveal>)}
            </div>
          )}
        </section>
      )}

      {/* ───────── Vault teaser ───────── */}
      <section className="grid lg:grid-cols-2 bg-paper-grey">
        <div className="relative min-h-[360px]"><Image src={img["home.vault"]} unoptimized={isUploaded(img["home.vault"])} alt="Rows of steel safe-deposit drawers" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" /></div>
        <div className="p-8 sm:p-12 lg:p-20 flex flex-col justify-center">
          <span className="eyebrow">Secure vault services</span>
          <h2 className="mt-5 text-display-md font-medium">Storage You Can Account For</h2>
          <p className="mt-6 text-[15px] leading-relaxed text-ink/70 max-w-lg">Cargo, commercial inventory, documents and high-value goods stored in recorded locations. Every intake, movement, visit and release is logged and visible in your account. Access is by approved appointment only.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/vault" className="btn-dark">Vault services</Link><Link href="/portal/vault/reserve" className="btn-outline-dark">Request storage</Link></div>
        </div>
      </section>

      {/* ───────── Testimonials (only real, consented) ───────── */}
      {testimonials.length > 0 && (
        <section className="container-site py-20 lg:py-28">
          <SectionHead eyebrow="Client feedback" title="What Our Clients Say" />
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.id} className="border-t-2 border-ink pt-6">
                <blockquote className="text-[17px] leading-relaxed">“{t.quote}”</blockquote>
                <figcaption className="mt-5 text-[13px] font-semibold">{t.author}{t.company && <span className="font-normal text-mute"> · {t.company}</span>}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {announcements.length > 0 && (
        <section className="container-site pb-10">
          {announcements.map((a) => (
            <div key={a.id} className="border-l-4 border-brand-yellow bg-paper-grey px-6 py-5 mb-3">
              <p className="text-[15px] font-semibold">{a.title}</p><p className="mt-1 text-[14px] text-ink/70">{a.body}</p>
            </div>
          ))}
        </section>
      )}

      {/* ───────── Contact CTA ───────── */}
      <section className="bg-brand-yellow">
        <div className="container-site py-16 lg:py-20 grid gap-8 lg:grid-cols-12 lg:items-end">
          <h2 className="lg:col-span-7 text-display-lg font-medium">Ready to move your cargo?</h2>
          <div className="lg:col-span-5 lg:text-right">
            <p className="text-[14px] text-ink/70">{[p.phone, p.email].filter(Boolean).join(" · ") || "Our team replies to every enquiry."}</p>
            {p.addressLine1 && <p className="mt-1 text-[14px] text-ink/70">{fullAddress(p)}</p>}
            <div className="mt-6 flex flex-wrap gap-3 lg:justify-end"><Link href="/quote" className="btn-dark">Get a Quote</Link><Link href="/contact" className="btn-outline-dark">Contact us</Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
