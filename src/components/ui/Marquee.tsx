import { LogoMark } from "@/components/site/Logo";

export function BigMarquee({ words }: { words: string[] }) {
  const row = (
    <div className="flex shrink-0 items-center gap-10 pr-10">
      {words.map((w, i) => (
        <span key={i} className="flex items-center gap-10">
          <span className="whitespace-nowrap text-[clamp(3.5rem,9vw,8.5rem)] font-medium leading-none tracking-[-0.04em]">{w}</span>
          <LogoMark className="h-[clamp(2.5rem,6vw,5.5rem)] w-[clamp(2.5rem,6vw,5.5rem)] text-brand-yellow" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="overflow-hidden py-10 lg:py-16" aria-hidden="true">
      <div className="flex w-max animate-marquee">{row}{row}</div>
    </div>
  );
}

export function Ticker({ items }: { items: string[] }) {
  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <span key={i} className="flex items-center whitespace-nowrap px-8 text-[15px] font-semibold uppercase tracking-[0.04em]">
          {t}<span className="ml-16 text-[12px]">✦</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="overflow-hidden bg-brand-yellow py-4 text-ink" aria-hidden="true">
      <div className="flex w-max animate-marquee [animation-duration:30s]">{row}{row}</div>
    </div>
  );
}
