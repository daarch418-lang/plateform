import Image from "next/image";

export function PageHero({ eyebrow, title, intro, image }: { eyebrow: string; title: string; intro?: string; image?: string }) {
  return (
    <section className="relative bg-ink text-white">
      <div className="grid lg:grid-cols-12">
        <div className="lg:col-span-7 container-site lg:max-w-none lg:pl-[max(3rem,calc((100vw-1360px)/2+3rem))] py-20 lg:py-28 flex flex-col justify-end">
          <span className="eyebrow-light">{eyebrow}</span>
          <h1 className="mt-6 text-display-lg font-medium max-w-3xl">{title}</h1>
          {intro && <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-white/65">{intro}</p>}
        </div>
        {image && (
          <div className="relative lg:col-span-5 min-h-[260px] lg:min-h-[440px]">
            <Image src={image} alt="" fill priority unoptimized={image?.startsWith("/api/")} sizes="(max-width:1024px) 100vw, 42vw" className="object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, aside }: { eyebrow: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-end mb-12 lg:mb-16">
      <div className="lg:col-span-8">
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="mt-5 text-display-md font-medium max-w-3xl">{title}</h2>
      </div>
      {aside && <div className="lg:col-span-4 text-[14px] leading-relaxed text-ink/60 lg:text-right">{aside}</div>}
    </div>
  );
}
