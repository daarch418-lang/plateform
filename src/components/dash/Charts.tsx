import { money } from "@/lib/format";

/** Minimal, dependency-free charts (server-rendered). */
export function MonthlyBars({ data, format }: { data: { label: string; value: number }[]; format?: "money" }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const fmt = (v: number) => (format === "money" ? money(v) : v.toLocaleString("en-US"));
  if (data.every((d) => d.value === 0)) return <p className="text-[14px] text-mute py-10 text-center">No data for this period yet.</p>;
  return (
    <div className="flex h-56 items-end gap-3" role="img" aria-label={data.map((d) => `${d.label}: ${fmt(d.value)}`).join(", ")}>
      {data.map((d, i) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
          <span className="text-[11px] font-semibold">{d.value ? fmt(d.value) : ""}</span>
          <div className={`w-full ${i === data.length - 1 ? "bg-brand-yellow" : "bg-ink"}`} style={{ height: `${(d.value / max) * 80}%`, minHeight: d.value ? 4 : 1 }} />
          <span className="text-[11px] text-mute">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function BarList({ data }: { data: { label: string; value: number }[] }) {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...sorted.map((d) => d.value));
  if (!sorted.length) return <p className="text-[14px] text-mute">No data yet.</p>;
  return (
    <ul className="space-y-3">
      {sorted.map((d) => (
        <li key={d.label} className="text-[13px]">
          <div className="flex justify-between"><span>{d.label}</span><span className="font-semibold">{d.value}</span></div>
          <div className="mt-1 h-1.5 bg-paper-grey"><div className="h-full bg-ink" style={{ width: `${(d.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
