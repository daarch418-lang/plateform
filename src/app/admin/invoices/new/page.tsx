import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Panel } from "@/components/dash/ui";
import { InvoiceForm } from "./Form";

export default async function NewInvoice({ searchParams }: { searchParams: Promise<{ customer?: string; shipment?: string }> }) {
  await requireStaff("invoices.manage");
  const sp = await searchParams;
  const [customers, shipments, reservations] = await Promise.all([
    db.customer.findMany({ take: 1000, orderBy: { createdAt: "desc" }, select: { id: true, accountNumber: true, companyName: true, user: { select: { name: true } } } }),
    db.shipment.findMany({ take: 2000, orderBy: { createdAt: "desc" }, select: { id: true, trackingRef: true, customerId: true, destinationCity: true } }),
    db.storageReservation.findMany({ where: { status: { in: ["APPROVED", "ACTIVE", "ENDED"] } }, take: 2000, select: { id: true, reference: true, customerId: true } }),
  ]);
  return (
    <>
      <PageTitle title="New invoice" sub="Invoices are created as drafts and become visible to the customer when issued." />
      <Panel className="max-w-4xl">
        <InvoiceForm init={{ customerId: sp.customer, shipmentId: sp.shipment }}
          customers={customers.map((c) => ({ id: c.id, label: `${c.companyName || c.user.name} · ${c.accountNumber}` }))}
          shipments={shipments.map((s) => ({ id: s.id, customerId: s.customerId, label: `${s.trackingRef} → ${s.destinationCity}` }))}
          reservations={reservations.map((r) => ({ id: r.id, customerId: r.customerId, label: r.reference }))} />
      </Panel>
    </>
  );
}
