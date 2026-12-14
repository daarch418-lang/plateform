import Link from "next/link";
import type { ShipmentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Empty, Pager } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, METHOD_LABEL, STATUS_LABEL } from "@/lib/format";

const SIZE = 20;

export default async function Shipments({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { customer } = await requireCustomer();
  const sp = await searchParams;
  const status = sp.status && sp.status in STATUS_LABEL ? (sp.status as ShipmentStatus) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = { customerId: customer.id, ...(status ? { status } : {}) };
  const [rows, total] = await Promise.all([
    db.shipment.findMany({ where, orderBy: { bookingDate: "desc" }, skip: (page - 1) * SIZE, take: SIZE }),
    db.shipment.count({ where }),
  ]);
  return (
    <>
      <PageTitle title="Shipments" sub="Your shipment history and delivery status" />
      <form className="mb-4 flex gap-2">
        <select name="status" defaultValue={status ?? ""} className="input h-10 max-w-xs text-[13px]">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn-dark btn-sm h-10">Filter</button>
      </form>
      {rows.length ? (
        <>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Reference</th><th>Route</th><th>Mode</th><th>Booked</th><th>ETA / delivered</th><th>Status</th></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}>
                <td><Link href={`/portal/shipments/${s.trackingRef}`} className="font-semibold underline-offset-4 hover:underline">{s.trackingRef}</Link></td>
                <td>{s.originCity}, {s.originCountry} → {s.destinationCity}, {s.destinationCountry}</td>
                <td>{METHOD_LABEL[s.method]}</td><td>{date(s.bookingDate)}</td><td>{date(s.deliveredAt ?? s.estimatedDelivery)}</td>
                <td><StatusBadge status={s.status} /></td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pager page={page} total={total} size={SIZE} base={`/portal/shipments${status ? `?status=${status}` : ""}`} />
        </>
      ) : <Empty title="No shipments found" text={status ? "Try a different filter." : "Shipments appear here once a booking is confirmed."} />}
    </>
  );
}
