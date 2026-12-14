import Link from "next/link";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { date, humanize } from "@/lib/format";

export default async function Documents() {
  const { customer } = await requireCustomer();
  const docs = await db.document.findMany({ where: { customerId: customer.id, visibleToCustomer: true }, orderBy: { createdAt: "desc" }, include: { shipment: { select: { trackingRef: true } }, inventory: { select: { reference: true } } }, take: 300 });
  return (
    <>
      <PageTitle title="Documents" sub="Shipping documents, storage receipts and contracts. Download links are private and expire after a few minutes." />
      {docs.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Document</th><th>Type</th><th>Related to</th><th>Added</th><th>Size</th><th></th></tr></thead>
          <tbody>{docs.map((d) => (
            <tr key={d.id}><td className="font-semibold">{d.title}</td><td>{humanize(d.kind)}</td>
              <td>{d.shipment ? <Link className="underline" href={`/portal/shipments/${d.shipment.trackingRef}`}>{d.shipment.trackingRef}</Link> : d.inventory?.reference ?? "—"}</td>
              <td>{date(d.createdAt)}</td><td>{(d.sizeBytes / 1024).toFixed(0)} KB</td><td className="text-right"><a href={`/api/documents/${d.id}`} className="btn-outline-dark btn-sm">Download</a></td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No documents yet" text="Bills of lading, air waybills, proofs of delivery and storage receipts will appear here." />}
    </>
  );
}
