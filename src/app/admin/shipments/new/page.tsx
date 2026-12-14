import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Panel } from "@/components/dash/ui";
import { ShipmentForm } from "../ShipmentForm";

export default async function NewShipment({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  await requireStaff("shipments.manage");
  const bid = (await searchParams).booking;
  const [customers, booking] = await Promise.all([
    db.customer.findMany({ orderBy: { createdAt: "desc" }, take: 500, select: { id: true, accountNumber: true, companyName: true, user: { select: { name: true, disabledAt: true } } } }),
    bid ? db.booking.findUnique({ where: { id: bid } }) : null,
  ]);
  return (
    <>
      <PageTitle title="New shipment" sub={booking ? `From booking ${booking.reference}` : "A unique tracking reference is generated automatically."} />
      <Panel className="max-w-4xl">
        <ShipmentForm customers={customers.filter((c) => !c.user.disabledAt).map((c) => ({ id: c.id, label: `${c.companyName || c.user.name} · ${c.accountNumber}` }))}
          init={booking ? { customerId: booking.customerId, bookingId: booking.id, method: booking.method, cargoDescription: booking.cargoDescription, pieces: booking.pieces, weightLbs: booking.weightLbs?.toString(), originCity: booking.originAddress.split(",").slice(-2, -1)[0]?.trim() ?? "", destinationCity: booking.destinationAddress.split(",").slice(-2, -1)[0]?.trim() ?? "" } : {}} />
      </Panel>
    </>
  );
}
