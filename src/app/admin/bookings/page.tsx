import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, METHOD_LABEL } from "@/lib/format";
import { setBookingStatus } from "../_actions/shipping";

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff("bookings.manage");
  const status = (await searchParams).status ?? "REQUESTED";
  const rows = await db.booking.findMany({
    where: status === "ALL" ? {} : { status: status as never }, orderBy: { createdAt: "desc" }, take: 200,
    include: { customer: { select: { accountNumber: true, companyName: true, user: { select: { name: true } } } }, shipment: { select: { id: true, trackingRef: true } } },
  });
  return (
    <>
      <PageTitle title="Bookings" sub="Confirm a booking by creating its shipment and tracking reference." />
      <div className="mb-4 flex flex-wrap gap-2 text-[12px]">{["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED", "ALL"].map((s) => <Link key={s} href={`?status=${s}`} className={`px-3 py-1.5 font-semibold ${s === status ? "bg-ink text-white" : "bg-white border border-ink/10"}`}>{s.toLowerCase()}</Link>)}</div>
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>Customer</th><th>Mode</th><th>Pickup → delivery</th><th>Pickup date</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{rows.map((b) => (
            <tr key={b.id}>
              <td className="font-semibold">{b.reference}</td>
              <td>{b.customer.companyName || b.customer.user.name}<span className="block text-[12px] text-mute">{b.customer.accountNumber}</span></td>
              <td>{METHOD_LABEL[b.method]}</td>
              <td className="max-w-[260px] text-[13px]">{b.originAddress}<br />→ {b.destinationAddress}<span className="block text-mute">{b.cargoDescription}</span></td>
              <td>{date(b.pickupDate)}</td><td><StatusBadge status={b.status} /></td>
              <td className="whitespace-nowrap">
                {b.shipment ? <Link href={`/admin/shipments/${b.shipment.id}`} className="underline">{b.shipment.trackingRef}</Link> : b.status === "REQUESTED" && (
                  <div className="flex gap-2"><Link href={`/admin/shipments/new?booking=${b.id}`} className="btn-yellow btn-sm">Confirm</Link>
                    <form action={setBookingStatus.bind(null, "CANCELLED")}><input type="hidden" name="id" value={b.id} /><button className="btn-outline-dark btn-sm">Cancel</button></form></div>
                )}
                {b.status === "CONFIRMED" && <form action={setBookingStatus.bind(null, "COMPLETED")} className="mt-2"><input type="hidden" name="id" value={b.id} /><button className="text-[12px] underline">Mark completed</button></form>}
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No bookings in this view" />}
    </>
  );
}
