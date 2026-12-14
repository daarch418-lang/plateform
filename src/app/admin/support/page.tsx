import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime } from "@/lib/format";

export default async function AdminSupport({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff("support.manage");
  const status = (await searchParams).status ?? "OPEN";
  const rows = await db.supportTicket.findMany({ where: status === "ALL" ? {} : { status: status as never }, orderBy: { updatedAt: "desc" }, take: 200, include: { customer: { select: { accountNumber: true, user: { select: { name: true } } } }, assignedTo: { select: { name: true } } } });
  return (
    <>
      <PageTitle title="Support" sub="Customer tickets and website contact enquiries" />
      <div className="mb-4 flex flex-wrap gap-2 text-[12px]">{["OPEN", "PENDING_CUSTOMER", "RESOLVED", "CLOSED", "ALL"].map((s) => <Link key={s} href={`?status=${s}`} className={`px-3 py-1.5 font-semibold ${s === status ? "bg-ink text-white" : "bg-white border border-ink/10"}`}>{s.replace("_", " ").toLowerCase()}</Link>)}</div>
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>From</th><th>Subject</th><th>Source</th><th>Priority</th><th>Assigned</th><th>Updated</th><th>Status</th></tr></thead>
          <tbody>{rows.map((t) => (
            <tr key={t.id}><td><Link href={`/admin/support/${t.id}`} className="font-semibold hover:underline">{t.reference}</Link></td><td>{t.customer ? `${t.customer.user.name} (${t.customer.accountNumber})` : `${t.contactName} · ${t.contactEmail}`}</td><td>{t.subject}</td><td>{t.source === "CONTACT_FORM" ? "Website" : "Portal"}</td><td><StatusBadge status={t.priority} /></td><td>{t.assignedTo?.name ?? "—"}</td><td>{dateTime(t.updatedAt)}</td><td><StatusBadge status={t.status} /></td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No tickets in this view" />}
    </>
  );
}
