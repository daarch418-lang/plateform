import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SERVICES, serviceBySlug } from "@/lib/content";
import { PageHero } from "@/components/ui/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { getSiteImages, isUploaded } from "@/lib/siteImages";
import { Icon } from "@/components/ui/Icons";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = serviceBySlug((await params).slug);
  return { title: s?.title ?? "Service", description: s?.short };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const img = await getSiteImages();
  const s = serviceBySlug((await params).slug);
  if (!s) notFound();
  const others = SERVICES.filter((o) => o.slug !== s.slug).slice(0, 3);
  return (
    <>
      <PageHero eyebrow="Service" title={s.title} intro={s.short} image={img[`service.${s.slug}`] ?? s.image} />
      <section className="container-site py-20 lg:py-28 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-[22px] leading-snug font-medium">{s.intro}</p>
          <h2 className="mt-14 eyebrow">How it works</h2>
          <ol className="mt-6 grid gap-px bg-ink/10 border border-ink/10 sm:grid-cols-2">
            {s.process.map((st, i) => (
              <Reveal key={st.title} delay={i * 0.05} className="bg-white p-7">
                <span className="text-[13px] font-semibold text-mute">Step {i + 1}</span>
                <h3 className="mt-2 text-[18px] font-semibold">{st.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink/70">{st.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-ink text-white p-8">
            <Icon name={s.icon} size={44} className="mb-6 text-white" />
            <h2 className="eyebrow-light">What&apos;s included</h2>
            <ul className="mt-6 space-y-3 text-[15px]">{s.points.map((pt) => <li key={pt} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 bg-brand-yellow" />{pt}</li>)}</ul>
          </div>
          <div className="bg-paper-grey p-8">
            <h2 className="eyebrow">Well suited to</h2>
            <ul className="mt-6 space-y-2 text-[15px]">{s.suited.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div className="bg-brand-yellow p-8">
            <p className="text-[20px] font-medium">Get a written quotation for {s.title.toLowerCase()}.</p>
            <Link href={`/quote?service=${s.slug}`} className="btn-dark mt-6">Request a quote</Link>
          </div>
        </aside>
      </section>
      <section className="bg-paper-grey py-16">
        <div className="container-site">
          <h2 className="eyebrow mb-8">Related services</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {others.map((o) => (
              <Link key={o.slug} href={`/services/${o.slug}`} className="group flex gap-4 items-center bg-white p-4">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden"><Image src={img[`service.${o.slug}`] ?? o.image} unoptimized={isUploaded(img[`service.${o.slug}`] ?? "")} alt="" fill sizes="96px" className="object-cover" /></div>
                <span className="text-[16px] font-medium group-hover:underline underline-offset-4">{o.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
