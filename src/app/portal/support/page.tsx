import Link from "next/link";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime } from "@/lib/format";

export default async function Support() {
  const { customer } = await requireCustomer();
  const rows = await db.supportTicket.findMany({ where: { customerId: customer.id }, orderBy: { updatedAt: "desc" }, take: 100 });
  return (
    <>
      <PageTitle title="Support" sub="Your support requests" actions={<Link href="/portal/support/new" className="btn-yellow btn-sm">New request</Link>} />
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>Subject</th><th>Category</th><th>Updated</th><th>Status</th></tr></thead>
          <tbody>{rows.map((t) => <tr key={t.id}><td><Link className="font-semibold hover:underline" href={`/portal/support/${t.id}`}>{t.reference}</Link></td><td>{t.subject}</td><td>{t.category}</td><td>{dateTime(t.updatedAt)}</td><td><StatusBadge status={t.status === "PENDING_CUSTOMER" ? "AWAITING_YOUR_REPLY" : t.status} /></td></tr>)}</tbody>
        </table></div>
      ) : <Empty title="No support requests" action={<Link href="/portal/support/new" className="btn-dark btn-sm">Contact support</Link>} />}
    </>
  );
}
