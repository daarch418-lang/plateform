import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Empty, Stat } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, humanize, money } from "@/lib/format";

export default async function AdminInvoices({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { user } = await requireStaff("invoices.view");
  const status = (await searchParams).status ?? "ALL";
  const [rows, issued, overdue, paid30] = await Promise.all([
    db.invoice.findMany({ where: status === "ALL" ? {} : { status: status as never }, orderBy: { createdAt: "desc" }, take: 200, include: { customer: { select: { accountNumber: true, companyName: true, user: { select: { name: true } } } } } }),
    db.invoice.aggregate({ where: { status: "ISSUED" }, _sum: { totalCents: true } }),
    db.invoice.aggregate({ where: { status: "ISSUED", dueAt: { lt: new Date() } }, _sum: { totalCents: true }, _count: true }),
    db.invoice.aggregate({ where: { status: "PAID", paidAt: { gte: new Date(Date.now() - 30 * 864e5) } }, _sum: { totalCents: true } }),
  ]);
  return (
    <>
      <PageTitle title="Invoices" actions={can(user.role, "invoices.manage") && <Link href="/admin/invoices/new" className="btn-yellow btn-sm">New invoice</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Outstanding" value={money(issued._sum.totalCents ?? 0)} tone="ink" />
        <Stat label={`Overdue (${overdue._count})`} value={money(overdue._sum.totalCents ?? 0)} tone="yellow" />
        <Stat label="Collected, last 30 days" value={money(paid30._sum.totalCents ?? 0)} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2 text-[12px]">{["ALL", "DRAFT", "ISSUED", "PAID", "VOID"].map((s) => <Link key={s} href={`?status=${s}`} className={`px-3 py-1.5 font-semibold ${s === status ? "bg-ink text-white" : "bg-white border border-ink/10"}`}>{s.toLowerCase()}</Link>)}</div>
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Number</th><th>Customer</th><th>Type</th><th>Issued</th><th>Due</th><th className="text-right">Total</th><th>Status</th></tr></thead>
          <tbody>{rows.map((i) => (
            <tr key={i.id}><td><Link href={`/admin/invoices/${i.id}`} className="font-semibold hover:underline">{i.number}</Link></td><td>{i.customer.companyName || i.customer.user.name}<span className="block text-[12px] text-mute">{i.customer.accountNumber}</span></td><td>{humanize(i.kind)}</td><td>{date(i.issuedAt)}</td>
              <td className={i.status === "ISSUED" && i.dueAt && i.dueAt < new Date() ? "text-red-700 font-semibold" : ""}>{date(i.dueAt)}</td><td className="text-right">{money(i.totalCents)}</td><td><StatusBadge status={i.status} /></td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No invoices" />}
    </>
  );
}
