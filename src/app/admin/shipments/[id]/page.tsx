import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Panel, DL } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ShipmentProgress } from "@/components/ui/Tracking";
import { dateTime, humanize, money, STATUS_LABEL } from "@/lib/format";
import { deleteTrackingEvent } from "../../_actions/shipping";
import { ShipmentForm } from "../ShipmentForm";
import { EventForm, DocUploadForm } from "./Forms";

export default async function AdminShipment({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireStaff("shipments.view");
  const s = await db.shipment.findUnique({
    where: { id: (await params).id },
    include: {
      customer: { include: { user: { select: { name: true, email: true } } } },
      events: { orderBy: { occurredAt: "desc" }, include: { createdBy: { select: { name: true } } } },
      documents: { orderBy: { createdAt: "desc" } }, invoices: true, booking: true,
    },
  });
  if (!s) notFound();
  const manage = can(user.role, "shipments.manage");
  return (
    <>
      <PageTitle title={s.trackingRef} sub={<><Link href="/admin/shipments" className="underline">← Shipments</Link> · {s.customer.companyName || s.customer.user.name} ({s.customer.accountNumber})</>}
        actions={<>{can(user.role, "invoices.manage") && <Link href={`/admin/invoices/new?customer=${s.customerId}&shipment=${s.id}`} className="btn-outline-dark btn-sm">Create invoice</Link>}<Link href={`/track?ref=${s.trackingRef}`} className="btn-outline-dark btn-sm" target="_blank">Public tracking page</Link></>} />
      <ShipmentProgress s={s} />
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3 space-y-6">
          {can(user.role, "tracking.update") && <Panel title="Record a milestone"><EventForm shipmentId={s.id} current={s.status} /></Panel>}
          <Panel title={`Milestone history (${s.events.length})`}>
            <ol className="space-y-4">{s.events.map((e) => (
              <li key={e.id} className="flex flex-wrap justify-between gap-3 border-b border-ink/5 pb-4 last:border-0 text-[14px]">
                <div><p className="font-semibold">{STATUS_LABEL[e.status]} <span className="font-normal text-mute">· {e.location}</span></p><p className="text-[12px] text-mute">{dateTime(e.occurredAt)} · recorded by {e.createdBy.name} at {dateTime(e.createdAt)}</p>{e.description && <p className="mt-1">{e.description}</p>}</div>
                {manage && (
                  <details className="text-[12px]"><summary className="cursor-pointer text-mute">Correct</summary>
                    <form action={deleteTrackingEvent} className="mt-2 flex gap-2"><input type="hidden" name="id" value={e.id} /><input name="reason" required placeholder="Reason (audited)" className="input h-8 text-[12px]" /><button className="btn-outline-dark btn-sm">Remove</button></form>
                  </details>
                )}
              </li>
            ))}</ol>
          </Panel>
          {manage && <Panel title="Edit shipment details"><ShipmentForm init={{ id: s.id, method: s.method, originCity: s.originCity, originCountry: s.originCountry, destinationCity: s.destinationCity, destinationCountry: s.destinationCountry, cargoDescription: s.cargoDescription, pieces: s.pieces, weightLbs: s.weightLbs?.toString(), estimatedDelivery: s.estimatedDelivery?.toISOString().slice(0, 10), internalNotes: s.internalNotes ?? "" }} /></Panel>}
        </div>
        <div className="xl:col-span-2 space-y-6">
          <Panel title="Customer"><DL items={[["Name", s.customer.user.name], ["Company", s.customer.companyName], ["Email", s.customer.user.email], ["Account", <Link key="a" href={`/admin/customers/${s.customerId}`} className="underline">{s.customer.accountNumber}</Link>]]} /></Panel>
          {s.booking && <Panel title="Booking"><DL items={[["Reference", s.booking.reference], ["Pickup", s.booking.originAddress], ["Delivery", s.booking.destinationAddress], ["Notes", s.booking.notes]]} /></Panel>}
          {s.internalNotes && <Panel title="Internal notes"><p className="text-[14px] whitespace-pre-line">{s.internalNotes}</p></Panel>}
          <Panel title="Documents">
            {s.documents.length > 0 && <ul className="mb-6 space-y-2 text-[14px]">{s.documents.map((d) => <li key={d.id} className="flex justify-between gap-2"><a className="underline" href={`/api/documents/${d.id}`}>{d.title}</a><span className="text-[12px] text-mute">{humanize(d.kind)}{d.visibleToCustomer ? "" : " · internal"}</span></li>)}</ul>}
            {can(user.role, "documents.manage") && <DocUploadForm shipmentId={s.id} />}
          </Panel>
          {s.invoices.length > 0 && <Panel title="Invoices"><ul className="space-y-2 text-[14px]">{s.invoices.map((i) => <li key={i.id} className="flex justify-between"><Link className="underline" href={`/admin/invoices/${i.id}`}>{i.number}</Link><span>{money(i.totalCents)} <StatusBadge status={i.status} /></span></li>)}</ul></Panel>}
        </div>
      </div>
    </>
  );
}
