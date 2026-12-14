import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { verifyChain, AUDIT_FIELDS } from "@/lib/ledger";
import { PageTitle, Pager } from "@/components/dash/ui";
import { dateTime } from "@/lib/format";

const SIZE = 50;

export default async function AuditLog({ searchParams }: { searchParams: Promise<{ q?: string; entity?: string; page?: string; verify?: string }> }) {
  await requireStaff("security.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.AuditLogWhereInput = { ...(sp.q ? { action: { contains: sp.q, mode: "insensitive" } } : {}), ...(sp.entity ? { entityId: sp.entity } : {}) };
  const [rows, total, chain] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { actor: { select: { name: true, email: true } } } }),
    db.auditLog.count({ where }),
    sp.verify ? verifyChain("auditLog", AUDIT_FIELDS) : null,
  ]);
  return (
    <>
      <PageTitle title="Audit log" sub="Every administrative and account action, append-only" actions={<Link href="?verify=1" className="btn-outline-dark btn-sm">Verify integrity</Link>} />
      {chain && <p className={`mb-6 border-l-4 px-4 py-3 text-[14px] ${chain.ok ? "border-ink bg-brand-yellow/30" : "border-red-700 bg-red-50"}`}>{chain.ok ? `Integrity verified: ${chain.checked} entries, hash chain intact.` : `INTEGRITY FAILURE at entry #${chain.brokenAt}.`}</p>}
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Action contains… e.g. invoice" className="input h-10 max-w-xs text-[13px]" /><input name="entity" defaultValue={sp.entity} placeholder="Entity id" className="input h-10 max-w-xs text-[13px]" /><button className="btn-dark btn-sm h-10">Filter</button></form>
      <div className="table-wrap"><table className="table text-[13px]">
        <thead><tr><th>#</th><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th><th>IP</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={String(r.id)}><td className="text-mute">{String(r.id)}</td><td className="whitespace-nowrap">{dateTime(r.createdAt)}</td><td>{r.actor?.name ?? "System"}<span className="block text-[11px] text-mute">{r.actorRole}</span></td><td className="font-semibold">{r.action}</td>
            <td>{r.entityType}<span className="block text-[11px] text-mute font-mono">{r.entityId}</span></td><td className="max-w-[300px] text-[12px] text-mute break-words">{r.metadata ? JSON.stringify(r.metadata) : ""}</td><td className="font-mono text-[12px]">{r.ip}</td></tr>
        ))}</tbody>
      </table></div>
      <Pager page={page} total={total} size={SIZE} base={`/admin/audit${sp.q ? `?q=${encodeURIComponent(sp.q)}` : ""}`} />
    </>
  );
}
