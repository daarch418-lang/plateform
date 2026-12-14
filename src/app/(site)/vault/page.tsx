import Image from "next/image";
import Link from "next/link";
import { VAULT_SERVICES } from "@/lib/content";
import { videosFor } from "@/lib/videos";
import { PageHero, SectionHead } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { getSiteImages, isUploaded } from "@/lib/siteImages";
import { Icon } from "@/components/ui/Icons";

export const metadata = { title: "Secure Vault Services" };

const STEPS = [
  ["Reserve", "Request storage in your account: type of space, dates and a description of the goods."],
  ["Intake", "Goods are received, checked against your description and assigned a recorded location."],
  ["Store", "Each item appears in your vault inventory with its location, intake date and status."],
  ["Access", "Visits are requested in advance for named persons and must be approved before arrival."],
  ["Release", "Items are released on your written instruction; the release is logged with date and handler."],
];

export default async function Vault() {
  const img = await getSiteImages();
  const vids = await videosFor(["WAREHOUSE"]);
  return (
    <>
      <PageHero eyebrow="Secure vault services" title="Secure storage with a complete record." intro="Cargo, inventory, documents and high-value goods — stored in recorded locations, accessed by appointment, and accounted for at every movement." image={img["vault.hero"]} />

      <section className="container-site py-20 lg:py-28">
        <SectionHead eyebrow="Storage services" title="What You Can Store With Us" />
        <div className="grid gap-px bg-ink/10 border border-ink/10 sm:grid-cols-2 lg:grid-cols-3">
          {VAULT_SERVICES.map((v, i) => (
            <Reveal key={v.title} delay={(i % 3) * 0.05} className="bg-white p-8">
              <span className="grid h-14 w-14 place-items-center bg-brand-yellow text-ink"><Icon name={v.icon} size={30} /></span>
              <h3 className="mt-6 text-[20px] font-semibold tracking-tight">{v.title}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-ink/70">{v.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-ink text-white py-20 lg:py-28">
        <div className="container-site">
          <span className="eyebrow-light">How storage works</span>
          <h2 className="mt-5 text-display-md font-medium max-w-2xl">From reservation to release, every step is logged.</h2>
          <ol className="mt-14 grid gap-px bg-white/10 md:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="bg-ink p-6 lg:p-8">
                <span className="text-[13px] text-brand-yellow font-semibold">0{i + 1}</span>
                <h3 className="mt-3 text-[18px] font-semibold">{t}</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-white/60">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-site py-20 lg:py-28 grid gap-12 lg:grid-cols-2 lg:items-center">
        {vids[0] ? <VideoPlayer video={vids[0]} /> : <div className="relative aspect-video"><Image src={img["vault.feature"]} unoptimized={isUploaded(img["vault.feature"])} alt="" fill className="object-cover" /></div>}
        <div>
          <span className="eyebrow">In your account</span>
          <h2 className="mt-5 text-display-md font-medium">Your storage, visible at all times</h2>
          <ul className="mt-8 space-y-3 text-[15px] text-ink/80">
            {["Inventory list with location and status", "Storage reservations and their approval status", "Authorized access requests for named visitors", "Activity record of every intake, visit and release", "Storage receipts and documentation to download", "Storage invoices and online payment"].map((x) => (
              <li key={x} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 bg-ink" />{x}</li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-3"><Link href="/portal/vault/reserve" className="btn-dark">Request storage</Link><Link href="/contact" className="btn-outline-dark">Speak to us</Link></div>
          <p className="mt-8 text-[12px] leading-relaxed text-mute">Storage terms, liability limits and insurance options are set out in your storage agreement. We recommend clients arrange insurance appropriate to the value of stored goods.</p>
        </div>
      </section>
    </>
  );
}
