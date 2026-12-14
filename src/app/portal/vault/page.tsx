import Link from "next/link";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Panel, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, dateTime, humanize, money } from "@/lib/format";
import { cancelAccess } from "../actions";

export default async function VaultPortal({ searchParams }: { searchParams: Promise<{ requested?: string; access?: string }> }) {
  const { customer } = await requireCustomer();
  const sp = await searchParams;
  const cid = customer.id;
  const [items, reservations, access, activity] = await Promise.all([
    db.vaultInventory.findMany({ where: { customerId: cid }, orderBy: { createdAt: "desc" }, include: { location: { select: { code: true, facility: true, type: true } } } }),
    db.storageReservation.findMany({ where: { customerId: cid }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.accessRequest.findMany({ where: { customerId: cid }, orderBy: { requestedFor: "desc" }, take: 20, include: { inventory: { select: { reference: true } } } }),
    db.vaultActivity.findMany({ where: { customerId: cid }, orderBy: { occurredAt: "desc" }, take: 30 }),
  ]);
  return (
    <>
      <PageTitle title="Vault storage" sub="Stored items, reservations, authorized access and activity" actions={<><Link href="/portal/vault/reserve" className="btn-yellow btn-sm">Request storage</Link><Link href="/portal/vault/access" className="btn-outline-dark btn-sm">Request access</Link></>} />
      {sp.requested && <p className="mb-6 border-l-4 border-ink bg-brand-yellow/30 px-4 py-3 text-[14px]">Reservation {sp.requested} submitted. Our vault team will review it.</p>}
      {sp.access && <p className="mb-6 border-l-4 border-ink bg-brand-yellow/30 px-4 py-3 text-[14px]">Access request {sp.access} submitted. Visits may only take place once approved.</p>}

      <Panel title="Stored items">
        {items.length ? (
          <div className="table-wrap -m-5 border-0"><table className="table">
            <thead><tr><th>Reference</th><th>Description</th><th>Category</th><th>Qty</th><th>Location</th><th>Declared value</th><th>Intake</th><th>Status</th></tr></thead>
            <tbody>{items.map((i) => (
              <tr key={i.id}><td className="font-semibold">{i.reference}</td><td>{i.description}</td><td>{i.category}</td><td>{i.quantity}</td><td>{i.location.code}<span className="block text-[12px] text-mute">{i.location.facility}</span></td><td>{money(i.declaredValueCents)}</td><td>{date(i.intakeAt)}</td><td><StatusBadge status={i.status} /></td></tr>
            ))}</tbody>
          </table></div>
        ) : <Empty title="Nothing in storage" text="Request a storage reservation to get started." />}
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Storage reservations">
          {reservations.length ? <ul className="divide-y divide-ink/10 -my-2">{reservations.map((r) => (
            <li key={r.id} className="py-3 flex justify-between gap-4 text-[14px]"><div><p className="font-semibold">{r.reference} · {humanize(r.storageType)}</p><p className="text-[13px] text-mute">{date(r.startDate)} – {r.endDate ? date(r.endDate) : "open-ended"}</p>{r.reviewNote && <p className="mt-1 text-[13px]">{r.reviewNote}</p>}</div><StatusBadge status={r.status} /></li>
          ))}</ul> : <p className="text-[14px] text-mute">No reservations.</p>}
        </Panel>
        <Panel title="Authorized access requests">
          {access.length ? <ul className="divide-y divide-ink/10 -my-2">{access.map((a) => (
            <li key={a.id} className="py-3 flex justify-between gap-4 text-[14px]">
              <div><p className="font-semibold">{a.reference} · {a.visitorName}</p><p className="text-[13px] text-mute">{dateTime(a.requestedFor)}{a.inventory ? ` · ${a.inventory.reference}` : ""}</p>{a.reviewNote && <p className="mt-1 text-[13px]">{a.reviewNote}</p>}</div>
              <div className="flex flex-col items-end gap-2"><StatusBadge status={a.status} />
                {["REQUESTED", "APPROVED"].includes(a.status) && <form action={cancelAccess}><input type="hidden" name="id" value={a.id} /><button className="text-[12px] underline">Cancel</button></form>}</div>
            </li>
          ))}</ul> : <p className="text-[14px] text-mute">No access requests.</p>}
        </Panel>
      </div>

      <div className="mt-6"><Panel title="Vault activity record">
        {activity.length ? <ol className="space-y-3 text-[14px]">{activity.map((a) => (
          <li key={a.id} className="grid grid-cols-[170px_1fr] gap-4"><span className="text-[13px] text-mute">{dateTime(a.occurredAt)}</span><span><b>{humanize(a.action)}</b> — {a.detail}</span></li>
        ))}</ol> : <p className="text-[14px] text-mute">No activity recorded yet.</p>}
      </Panel></div>
    </>
  );
}
