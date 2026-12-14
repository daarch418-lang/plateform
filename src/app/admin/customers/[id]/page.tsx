import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Panel, DL } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, dateTime, money } from "@/lib/format";
import { setUserDisabled, unlockUser, forceSignOut } from "../../_actions/people";
import { DocUploadForm } from "../../shipments/[id]/Forms";

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const { user: me } = await requireStaff("customers.view");
  const c = await db.customer.findUnique({
    where: { id: (await params).id },
    include: {
      user: true,
      shipments: { orderBy: { bookingDate: "desc" }, take: 10 },
      invoices: { orderBy: { createdAt: "desc" }, take: 10 },
      inventory: { where: { status: { not: "RELEASED" } }, include: { location: true } },
      tickets: { orderBy: { updatedAt: "desc" }, take: 5 },
    },
  });
  if (!c) notFound();
  const u = c.user;
  const manage = can(me.role, "customers.manage");
  return (
    <>
      <PageTitle title={u.name} sub={<><Link href="/admin/customers" className="underline">← Customers</Link> · {c.accountNumber}</>}
        actions={manage && (
          <>
            {u.lockedUntil && u.lockedUntil > new Date() && <form action={unlockUser}><input type="hidden" name="id" value={u.id} /><button className="btn-outline-dark btn-sm">Unlock</button></form>}
            {can(me.role, "security.view") && <form action={forceSignOut}><input type="hidden" name="id" value={u.id} /><button className="btn-outline-dark btn-sm">Sign out everywhere</button></form>}
            <form action={setUserDisabled} className="flex gap-2"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="disable" value={u.disabledAt ? "0" : "1"} />
              {!u.disabledAt && <input name="reason" required placeholder="Reason" className="input h-9 w-40 text-[12px]" />}
              <button className={u.disabledAt ? "btn-dark btn-sm" : "btn-outline-dark btn-sm"}>{u.disabledAt ? "Re-enable account" : "Disable account"}</button></form>
          </>
        )} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Account">
          <DL items={[["Email", u.email], ["Phone", u.phone], ["Company", c.companyName], ["Address", [c.addressLine1, c.addressLine2, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(", ")],
            ["Email verified", u.emailVerifiedAt ? date(u.emailVerifiedAt) : "No"], ["Two-step verification", u.mfaEnabled ? "On" : "Off"], ["Registered", date(c.createdAt)], ["Last sign-in", dateTime(u.lastLoginAt)], ["Status", u.disabledAt ? `Disabled ${date(u.disabledAt)}` : "Active"]]} />
        </Panel>
        <Panel title="Recent shipments" className="xl:col-span-2" action={can(me.role, "shipments.manage") && <Link href="/admin/shipments/new" className="text-[12px] underline">New shipment</Link>}>
          {c.shipments.length ? <ul className="divide-y divide-ink/10 -my-2">{c.shipments.map((s) => <li key={s.id} className="flex justify-between py-2.5 text-[14px]"><Link href={`/admin/shipments/${s.id}`} className="font-semibold hover:underline">{s.trackingRef}</Link><span className="text-mute">{s.originCity} → {s.destinationCity}</span><StatusBadge status={s.status} /></li>)}</ul> : <p className="text-[14px] text-mute">No shipments.</p>}
        </Panel>
        <Panel title="Invoices" className="xl:col-span-1">
          {c.invoices.length ? <ul className="space-y-2 text-[14px]">{c.invoices.map((i) => <li key={i.id} className="flex justify-between"><Link href={`/admin/invoices/${i.id}`} className="underline">{i.number}</Link><span>{money(i.totalCents)} <StatusBadge status={i.status} /></span></li>)}</ul> : <p className="text-[14px] text-mute">No invoices.</p>}
        </Panel>
        <Panel title="Stored items">
          {c.inventory.length ? <ul className="space-y-2 text-[14px]">{c.inventory.map((i) => <li key={i.id}><b>{i.reference}</b> · {i.description} <span className="text-mute">({i.location.code})</span></li>)}</ul> : <p className="text-[14px] text-mute">Nothing in storage.</p>}
        </Panel>
        {can(me.role, "documents.manage") && <Panel title="Upload account document"><DocUploadForm customerId={c.id} /></Panel>}
      </div>
    </>
  );
}
