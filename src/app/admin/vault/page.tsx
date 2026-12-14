import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Panel, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, dateTime, humanize, money } from "@/lib/format";
import { moveOrRelease } from "../_actions/vault";
import { IntakeForm, LocationForm } from "./Forms";

export default async function AdminVault({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const { user } = await requireStaff("vault.view");
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const manage = can(user.role, "vault.manage");
  const [locations, items, activity, customers] = await Promise.all([
    db.vaultLocation.findMany({ orderBy: { code: "asc" }, include: { _count: { select: { inventory: { where: { status: "IN_STORAGE" } } } } } }),
    db.vaultInventory.findMany({
      where: { status: sp.show === "released" ? "RELEASED" : { not: "RELEASED" }, ...(q ? { OR: [{ reference: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }, { customer: { accountNumber: { contains: q, mode: "insensitive" } } }] } : {}) },
      orderBy: { intakeAt: "desc" }, take: 200,
      include: { location: true, customer: { select: { accountNumber: true, companyName: true, user: { select: { name: true } } } } },
    }),
    db.vaultActivity.findMany({ orderBy: { occurredAt: "desc" }, take: 15, include: { customer: { select: { accountNumber: true } } } }),
    manage ? db.customer.findMany({ take: 1000, select: { id: true, accountNumber: true, companyName: true, user: { select: { name: true } } } }) : [],
  ]);
  const activeLocs = locations.filter((l) => l.active);
  return (
    <>
      <PageTitle title="Vault inventory" sub={`${items.length} items shown · ${locations.length} locations`} />
      <form className="mb-4 flex flex-wrap gap-2"><input name="q" defaultValue={q} placeholder="Search reference, description, account…" className="input h-10 max-w-sm text-[13px]" />
        <select name="show" defaultValue={sp.show ?? ""} className="input h-10 max-w-[180px] text-[13px]"><option value="">In storage</option><option value="released">Released</option></select><button className="btn-dark btn-sm h-10">Search</button></form>
      {items.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>Customer</th><th>Description</th><th>Qty</th><th>Declared</th><th>Location</th><th>Intake</th><th>Status</th>{manage && <th>Actions</th>}</tr></thead>
          <tbody>{items.map((i) => (
            <tr key={i.id}>
              <td className="font-semibold">{i.reference}</td><td>{i.customer.companyName || i.customer.user.name}<span className="block text-[12px] text-mute">{i.customer.accountNumber}</span></td>
              <td>{i.description}<span className="block text-[12px] text-mute">{i.category}</span></td><td>{i.quantity}</td><td>{money(i.declaredValueCents)}</td><td>{i.location.code}</td><td>{date(i.intakeAt)}</td><td><StatusBadge status={i.status} /></td>
              {manage && <td className="whitespace-nowrap">{i.status !== "RELEASED" && (
                <details><summary className="cursor-pointer text-[12px] underline">Move / release</summary>
                  <form action={moveOrRelease} className="mt-2 flex gap-1"><input type="hidden" name="id" value={i.id} /><input type="hidden" name="op" value="move" />
                    <select name="locationId" className="input h-8 text-[12px] w-36">{activeLocs.filter((l) => l.id !== i.locationId).map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}</select><button className="btn-outline-dark btn-sm h-8">Move</button></form>
                  <form action={moveOrRelease} className="mt-2 flex gap-1"><input type="hidden" name="id" value={i.id} /><input type="hidden" name="op" value="release" /><input name="note" placeholder="Released to / instruction ref" required className="input h-8 text-[12px] w-36" /><button className="btn-dark btn-sm h-8">Release</button></form>
                </details>)}</td>}
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No items found" />}

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {manage && <Panel title="Record intake"><IntakeForm customers={customers.map((c) => ({ id: c.id, label: `${c.companyName || c.user.name} · ${c.accountNumber}` }))} locations={activeLocs.map((l) => ({ id: l.id, label: `${l.code} — ${l.name} (${humanize(l.type)})` }))} /></Panel>}
        <Panel title="Locations">
          {locations.length ? <ul className="mb-6 divide-y divide-ink/10 text-[14px]">{locations.map((l) => <li key={l.id} className="flex justify-between py-2"><span><b>{l.code}</b> · {l.name} <span className="text-mute">({humanize(l.type)}, {l.facility})</span></span><span className={l._count.inventory >= l.capacity ? "text-red-700 font-semibold" : ""}>{l._count.inventory}/{l.capacity}</span></li>)}</ul> : <p className="mb-6 text-[14px] text-mute">No locations yet. Add your first storage location below.</p>}
          {manage && <LocationForm />}
        </Panel>
        <Panel title="Recent vault activity" className="xl:col-span-2">
          {activity.length ? <ul className="space-y-2 text-[13px]">{activity.map((a) => <li key={a.id}><span className="text-mute">{dateTime(a.occurredAt)}</span> · <b>{humanize(a.action)}</b> · {a.detail} {a.customer && <span className="text-mute">({a.customer.accountNumber})</span>}</li>)}</ul> : <p className="text-[14px] text-mute">No activity.</p>}
        </Panel>
      </div>
    </>
  );
}
