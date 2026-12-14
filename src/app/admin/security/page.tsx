import Link from "next/link";
import type { Prisma, Severity } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { verifyChain, SECURITY_FIELDS } from "@/lib/ledger";
import { PageTitle, Panel, Stat, Pager } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime, humanize } from "@/lib/format";
import { acknowledgeEvent } from "./actions";
import { forceSignOut } from "../_actions/people";

const SIZE = 50;

export default async function SecurityEvents({ searchParams }: { searchParams: Promise<{ severity?: string; type?: string; ip?: string; page?: string; verify?: string }> }) {
  await requireStaff("security.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.SecurityEventWhereInput = {
    ...(sp.severity ? { severity: sp.severity as Severity } : {}), ...(sp.type ? { type: sp.type } : {}), ...(sp.ip ? { ip: sp.ip } : {}),
  };
  const day = new Date(Date.now() - 864e5);
  const [rows, total, failed24, locked24, high, topIps, chain] = await Promise.all([
    db.securityEvent.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { ack: true } }),
    db.securityEvent.count({ where }),
    db.securityEvent.count({ where: { type: "LOGIN_FAILED", createdAt: { gte: day } } }),
    db.securityEvent.count({ where: { type: "ACCOUNT_LOCKED", createdAt: { gte: day } } }),
    db.securityEvent.count({ where: { severity: { in: ["HIGH", "CRITICAL"] }, ack: null } }),
    db.securityEvent.groupBy({ by: ["ip"], where: { type: { in: ["LOGIN_FAILED", "MFA_FAILED", "RATE_LIMITED", "FORBIDDEN_ACCESS"] }, createdAt: { gte: day }, ip: { not: null } }, _count: true, orderBy: { _count: { ip: "desc" } }, take: 8 }),
    sp.verify ? verifyChain("securityEvent", SECURITY_FIELDS) : null,
  ]);
  const qs = new URLSearchParams(Object.entries({ severity: sp.severity, type: sp.type, ip: sp.ip }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <PageTitle title="Security events" sub="Append-only, hash-chained log of authentication and access activity" actions={<><Link href="?verify=1" className="btn-outline-dark btn-sm">Verify log integrity</Link><Link href={`/admin/security/report${qs ? `?${qs}` : ""}`} className="btn-dark btn-sm">Incident report</Link></>} />
      {chain && <p className={`mb-6 border-l-4 px-4 py-3 text-[14px] ${chain.ok ? "border-ink bg-brand-yellow/30" : "border-red-700 bg-red-50"}`}>{chain.ok ? `Integrity verified: ${chain.checked} events, hash chain intact.` : `INTEGRITY FAILURE at event #${chain.brokenAt} — the log may have been altered. Preserve the database and escalate.`}</p>}
      <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
        <Stat label="Unacknowledged high/critical" value={high} tone={high ? "yellow" : "white"} href="?severity=HIGH" />
        <Stat label="Failed sign-ins (24h)" value={failed24} href="?type=LOGIN_FAILED" />
        <Stat label="Account lockouts (24h)" value={locked24} href="?type=ACCOUNT_LOCKED" />
        <Stat label="Total events" value={total} tone="ink" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-4">
        <Panel title="Most active sources (24h)">
          {topIps.length ? <ul className="space-y-2 text-[13px]">{topIps.map((t) => <li key={t.ip} className="flex justify-between"><Link href={`?ip=${t.ip}`} className="font-mono underline">{t.ip}</Link><span>{t._count}</span></li>)}</ul> : <p className="text-[13px] text-mute">No suspicious activity.</p>}
          <p className="mt-4 text-[12px] text-mute">IP addresses are as observed by the server or trusted proxy. To report abuse, use the incident report with your hosting provider or law enforcement. Never attempt to access or retaliate against a source.</p>
        </Panel>
        <div className="xl:col-span-3">
          <form className="mb-3 flex flex-wrap gap-2">
            <select name="severity" defaultValue={sp.severity ?? ""} className="input h-9 w-auto text-[12px]"><option value="">All severities</option>{["INFO", "LOW", "MEDIUM", "HIGH", "CRITICAL"].map((s) => <option key={s}>{s}</option>)}</select>
            <input name="type" defaultValue={sp.type} placeholder="Type e.g. LOGIN_FAILED" className="input h-9 w-48 text-[12px]" />
            <input name="ip" defaultValue={sp.ip} placeholder="IP address" className="input h-9 w-40 text-[12px]" />
            <button className="btn-dark btn-sm h-9">Filter</button>
          </form>
          <div className="table-wrap"><table className="table text-[13px]">
            <thead><tr><th>#</th><th>Time</th><th>Severity</th><th>Event</th><th>Account</th><th>Source IP</th><th>Details</th><th></th></tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={String(e.id)}>
                <td className="text-mute">{String(e.id)}</td><td className="whitespace-nowrap">{dateTime(e.createdAt)}</td><td><StatusBadge status={e.severity} /></td><td>{humanize(e.type)}</td>
                <td>{e.email ?? "—"}</td><td className="font-mono">{e.ip ?? "—"}</td>
                <td className="max-w-[240px] text-[12px] text-mute break-words">{e.metadata ? JSON.stringify(e.metadata) : ""}{e.path ? ` ${e.path}` : ""}<span className="block truncate" title={e.userAgent ?? ""}>{e.userAgent}</span></td>
                <td className="whitespace-nowrap">{e.ack ? <span className="text-[12px] text-mute">Reviewed</span> : ["HIGH", "CRITICAL", "MEDIUM"].includes(e.severity) && (
                  <div className="flex flex-col gap-1">
                    <form action={acknowledgeEvent} className="flex gap-1"><input type="hidden" name="id" value={String(e.id)} /><input name="note" placeholder="Note" className="input h-7 w-24 text-[11px]" /><button className="btn-outline-dark btn-sm h-7">Ack</button></form>
                    {e.userId && <form action={forceSignOut}><input type="hidden" name="id" value={e.userId} /><button className="text-[11px] underline">Revoke user sessions</button></form>}
                  </div>)}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pager page={page} total={total} size={SIZE} base={`/admin/security${qs ? `?${qs}` : ""}`} />
        </div>
      </div>
    </>
  );
}
