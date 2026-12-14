import Link from "next/link";

export function PageTitle({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[28px] sm:text-[32px] font-medium tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-[14px] text-mute">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`bg-white border border-ink/10 ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em]">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value, tone = "white", href }: { label: string; value: React.ReactNode; tone?: "white" | "ink" | "yellow"; href?: string }) {
  const cls = tone === "ink" ? "bg-ink text-white" : tone === "yellow" ? "bg-brand-yellow" : "bg-white border border-ink/10";
  const body = (
    <div className={`p-5 h-full flex flex-col justify-between min-h-[120px] ${cls}`}>
      <p className="text-[12px] font-medium opacity-70">{label}</p>
      <p className="mt-4 text-[32px] font-medium tracking-tight leading-none">{value}</p>
    </div>
  );
  return href ? <Link href={href} className="block hover:opacity-90">{body}</Link> : body;
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-ink/20 bg-white px-6 py-14 text-center">
      <span className="mx-auto block h-2 w-2 bg-brand-yellow" />
      <p className="mt-4 text-[16px] font-semibold">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-md text-[14px] text-mute">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function DL({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}><dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">{k}</dt><dd className="mt-1 text-[14px] break-words">{v ?? "—"}</dd></div>
      ))}
    </dl>
  );
}

export function Pager({ page, total, size, base }: { page: number; total: number; size: number; base: string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const href = (p: number) => `${base}${base.includes("?") ? "&" : "?"}page=${p}`;
  return (
    <div className="mt-4 flex items-center justify-between text-[13px]">
      <span className="text-mute">Page {page} of {pages} · {total} records</span>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="btn-outline-dark btn-sm">Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className="btn-outline-dark btn-sm">Next</Link>}
      </div>
    </div>
  );
}
