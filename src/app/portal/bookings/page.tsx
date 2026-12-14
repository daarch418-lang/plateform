import Link from "next/link";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, METHOD_LABEL } from "@/lib/format";

export default async function Bookings({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const { customer } = await requireCustomer();
  const created = (await searchParams).created;
  const rows = await db.booking.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, include: { shipment: { select: { trackingRef: true } } }, take: 100 });
  return (
    <>
      <PageTitle title="Bookings" sub="Shipping service bookings and their confirmation status" actions={<Link href="/portal/bookings/new" className="btn-yellow btn-sm">New booking</Link>} />
      {created && <p className="mb-6 border-l-4 border-ink bg-brand-yellow/30 px-4 py-3 text-[14px]">Booking {created} received. We will confirm it and assign a tracking reference.</p>}
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>Mode</th><th>From</th><th>To</th><th>Pickup</th><th>Status</th><th>Tracking</th></tr></thead>
          <tbody>{rows.map((b) => (
            <tr key={b.id}><td className="font-semibold">{b.reference}</td><td>{METHOD_LABEL[b.method]}</td><td className="max-w-[200px]">{b.originAddress}</td><td className="max-w-[200px]">{b.destinationAddress}</td><td>{date(b.pickupDate)}</td><td><StatusBadge status={b.status} /></td>
              <td>{b.shipment ? <Link href={`/portal/shipments/${b.shipment.trackingRef}`} className="underline">{b.shipment.trackingRef}</Link> : "—"}</td></tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No bookings yet" action={<Link href="/portal/bookings/new" className="btn-dark btn-sm">Book a shipment</Link>} />}
    </>
  );
}
