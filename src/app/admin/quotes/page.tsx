import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime, METHOD_LABEL, money } from "@/lib/format";

export default async function AdminQuotes({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff("quotes.manage");
  const status = (await searchParams).status ?? "OPEN";
  const where = status === "OPEN" ? { status: { in: ["NEW", "REVIEWING"] as never[] } } : status === "ALL" ? {} : { status: status as never };
  const rows = await db.quotation.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Quotations" />
      <div className="mb-4 flex flex-wrap gap-2 text-[12px]">{["OPEN", "QUOTED", "ACCEPTED", "DECLINED", "EXPIRED", "ALL"].map((s) => <Link key={s} href={`?status=${s}`} className={`px-3 py-1.5 font-semibold ${s === status ? "bg-ink text-white" : "bg-white border border-ink/10"}`}>{s.toLowerCase()}</Link>)}</div>
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>Contact</th><th>Route</th><th>Mode</th><th>Received</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{rows.map((q) => (
            <tr key={q.id}><td><Link className="font-semibold hover:underline" href={`/admin/quotes/${q.id}`}>{q.reference}</Link></td><td>{q.contactName}<span className="block text-[12px] text-mute">{q.companyName ?? q.contactEmail}</span></td>
              <td>{q.originCity}, {q.originCountry} → {q.destinationCity}, {q.destinationCountry}</td><td>{METHOD_LABEL[q.method]}</td><td>{dateTime(q.createdAt)}</td><td>{money(q.quotedAmountCents)}</td><td><StatusBadge status={q.status} /></td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No quotations in this view" />}
    </>
  );
}
