import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Panel, DL } from "@/components/dash/ui";
import { ShipmentProgress, EventTimeline } from "@/components/ui/Tracking";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { humanize, lbs, money, date } from "@/lib/format";

export default async function ShipmentDetail({ params }: { params: Promise<{ ref: string }> }) {
  const { customer } = await requireCustomer();
  const s = await db.shipment.findFirst({
    where: { trackingRef: (await params).ref, customerId: customer.id },
    include: { events: { orderBy: { occurredAt: "desc" } }, documents: { where: { visibleToCustomer: true }, orderBy: { createdAt: "desc" } }, invoices: { where: { status: { not: "DRAFT" } } }, booking: true },
  });
  if (!s) notFound();
  return (
    <>
      <PageTitle title={`Shipment ${s.trackingRef}`} sub={<Link href="/portal/shipments" className="underline">← All shipments</Link>} actions={<Link href={`/portal/support/new?subject=${encodeURIComponent(`Shipment ${s.trackingRef}`)}&category=Shipment`} className="btn-outline-dark btn-sm">Get help with this shipment</Link>} />
      <ShipmentProgress s={s} />
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Milestones" className="xl:col-span-2"><EventTimeline events={s.events} /></Panel>
        <div className="space-y-6">
          <Panel title="Details"><DL items={[["Cargo", s.cargoDescription], ["Pieces", s.pieces], ["Weight", lbs(s.weightLbs)], ["Booking", s.booking?.reference ?? "—"]]} /></Panel>
          <Panel title="Documents">
            {s.documents.length ? <ul className="space-y-3">{s.documents.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 text-[14px]"><span>{d.title}<span className="block text-[12px] text-mute">{humanize(d.kind)} · {date(d.createdAt)}</span></span><a href={`/api/documents/${d.id}`} className="btn-outline-dark btn-sm">Download</a></li>
            ))}</ul> : <p className="text-[14px] text-mute">Documents such as the bill of lading or proof of delivery will appear here.</p>}
          </Panel>
          {s.invoices.length > 0 && <Panel title="Invoices"><ul className="space-y-3">{s.invoices.map((i) => (
            <li key={i.id} className="flex items-center justify-between text-[14px]"><Link href={`/portal/invoices/${i.id}`} className="underline">{i.number}</Link><span>{money(i.totalCents)} <StatusBadge status={i.status} /></span></li>
          ))}</ul></Panel>}
        </div>
      </div>
    </>
  );
}
