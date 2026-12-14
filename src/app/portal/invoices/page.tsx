import Link from "next/link";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, humanize, money } from "@/lib/format";

export default async function Invoices() {
  const { customer } = await requireCustomer();
  const rows = await db.invoice.findMany({ where: { customerId: customer.id, status: { not: "DRAFT" } }, orderBy: { issuedAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Invoices" sub="Shipping and storage invoices, payments and receipts" />
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Invoice</th><th>Type</th><th>Issued</th><th>Due</th><th className="text-right">Total</th><th>Status</th><th></th></tr></thead>
          <tbody>{rows.map((i) => (
            <tr key={i.id}><td className="font-semibold">{i.number}</td><td>{humanize(i.kind)}</td><td>{date(i.issuedAt)}</td><td>{date(i.dueAt)}</td><td className="text-right">{money(i.totalCents, i.currency)}</td><td><StatusBadge status={i.status} /></td>
              <td className="text-right"><Link href={`/portal/invoices/${i.id}`} className="btn-outline-dark btn-sm">{i.status === "ISSUED" ? "View & pay" : "View"}</Link></td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No invoices" text="Invoices appear here once issued." />}
    </>
  );
}
