import type { Prisma, Severity } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { verifyChain, SECURITY_FIELDS } from "@/lib/ledger";
import { getProfile } from "@/lib/settings";
import { audit } from "@/lib/audit";
import { dateTime, humanize } from "@/lib/format";
import { PrintButton } from "@/components/dash/PrintButton";

/** Printable incident report for hosting-provider abuse desks or law enforcement. */
export default async function IncidentReport({ searchParams }: { searchParams: Promise<{ severity?: string; type?: string; ip?: string; from?: string; to?: string }> }) {
  const { user } = await requireStaff("security.view");
  const sp = await searchParams;
  const from = sp.from ? new Date(sp.from) : new Date(Date.now() - 7 * 864e5);
  const to = sp.to ? new Date(sp.to) : new Date();
  const where: Prisma.SecurityEventWhereInput = { createdAt: { gte: from, lte: to }, severity: sp.severity ? (sp.severity as Severity) : { in: ["MEDIUM", "HIGH", "CRITICAL"] }, ...(sp.type ? { type: sp.type } : {}), ...(sp.ip ? { ip: sp.ip } : {}) };
  const [p, events, chain] = await Promise.all([getProfile(), db.securityEvent.findMany({ where, orderBy: { id: "asc" }, take: 2000 }), verifyChain("securityEvent", SECURITY_FIELDS)]);
  await audit({ id: user.id, role: user.role }, "security.report", "SecurityEvent", null, { from: from.toISOString(), to: to.toISOString(), count: events.length, ip: sp.ip });
  const ips = [...new Set(events.map((e) => e.ip).filter(Boolean))];
  return (
    <div className="bg-white p-8 max-w-5xl print:p-0">
      <div className="no-print mb-6 flex flex-wrap items-end gap-3">
        <form className="flex flex-wrap gap-2 items-end text-[12px]">
          <label>From<input type="date" name="from" defaultValue={from.toISOString().slice(0, 10)} className="input h-9" /></label>
          <label>To<input type="date" name="to" defaultValue={to.toISOString().slice(0, 10)} className="input h-9" /></label>
          <label>IP<input name="ip" defaultValue={sp.ip} className="input h-9" /></label>
          <button className="btn-dark btn-sm h-9">Update</button>
        </form>
        <PrintButton />
      </div>
      <h1 className="text-[26px] font-semibold">Security incident report</h1>
      <p className="mt-1 text-[13px] text-mute">{p.legalName || p.brandName} · generated {dateTime(new Date())} by {user.name}</p>
      <section className="mt-6 grid gap-2 text-[14px]">
        <p><b>Period:</b> {dateTime(from)} – {dateTime(to)}</p>
        <p><b>Events included:</b> {events.length}{sp.ip ? ` (source IP ${sp.ip})` : ""}</p>
        <p><b>Distinct source IPs:</b> {ips.join(", ") || "—"}</p>
        <p><b>Log integrity:</b> {chain.ok ? `verified — SHA-256 hash chain intact across ${chain.checked} events` : `FAILED at event #${chain.brokenAt}`}</p>
        <p className="text-[12px] text-mute">IP addresses are those observed by our server or trusted reverse proxy. Timestamps are recorded in UTC and shown in US Eastern time. Each event row carries a hash linking it to the previous row; any alteration breaks the chain.</p>
      </section>
      <table className="mt-6 w-full text-[11px] border-collapse">
        <thead><tr className="border-b border-ink text-left"><th className="py-1">#</th><th>Time</th><th>Severity</th><th>Event</th><th>Account</th><th>Source IP</th><th>User agent / details</th><th>Hash</th></tr></thead>
        <tbody>{events.map((e) => (
          <tr key={String(e.id)} className="border-b border-ink/10 align-top"><td className="py-1">{String(e.id)}</td><td>{dateTime(e.createdAt)}</td><td>{e.severity}</td><td>{humanize(e.type)}</td><td>{e.email ?? ""}</td><td className="font-mono">{e.ip}</td><td className="break-all">{e.userAgent}<br />{e.metadata ? JSON.stringify(e.metadata) : ""}</td><td className="font-mono">{e.hash.slice(0, 16)}…</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}
