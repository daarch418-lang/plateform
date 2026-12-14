import Link from "next/link";

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M9 4h7L9 28H2z" fill="#F5D329" />
      <path d="M21 4h7l-7 24h-7z" fill="currentColor" />
    </svg>
  );
}

export function Logo({ name, dark = false, href = "/" }: { name: string; dark?: boolean; href?: string }) {
  const [first, ...rest] = name.split(" ");
  return (
    <Link href={href} className={`flex items-center gap-2.5 ${dark ? "text-white" : "text-ink"}`} aria-label={`${name} home`}>
      <LogoMark />
      <span className="text-[19px] font-bold tracking-[-0.02em] leading-none">
        {first}
        {rest.length > 0 && <span className="font-medium opacity-60"> {rest.join(" ")}</span>}
      </span>
    </Link>
  );
}
