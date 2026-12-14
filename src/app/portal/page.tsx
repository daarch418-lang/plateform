import Link from "next/link";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { videosFor } from "@/lib/videos";
import { PageTitle, Panel, Stat, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { date, METHOD_LABEL, money } from "@/lib/format";

export default async function PortalHome() {
  const { user, customer } = await requireCustomer();
  const cid = customer.id;
  const [active, delivered, stored, unpaid, recent, notes, announcements, vids] = await Promise.all([
    db.shipment.count({ where: { customerId: cid, status: { notIn: ["DELIVERED", "CANCELLED"] } } }),
    db.shipment.count({ where: { customerId: cid, status: "DELIVERED" } }),
    db.vaultInventory.count({ where: { customerId: cid, status: "IN_STORAGE" } }),
    db.invoice.aggregate({ where: { customerId: cid, status: "ISSUED" }, _sum: { totalCents: true }, _count: true }),
    db.shipment.findMany({ where: { customerId: cid }, orderBy: { updatedAt: "desc" }, take: 5 }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.announcement.findMany({ where: { published: true, audience: { in: ["CUSTOMERS", "PUBLIC"] } }, orderBy: { publishedAt: "desc" }, take: 3 }),
    videosFor(["PORTAL", "CUSTOMER_INFO"], { includePrivate: true }),
  ]);
  return (
    <>
      <PageTitle title={`Welcome, ${user.name.split(" ")[0]}`} sub={`${customer.companyName ? customer.companyName + " · " : ""}Account ${customer.accountNumber}`}
        actions={<><Link href="/portal/bookings/new" className="btn-yellow btn-sm">Book a shipment</Link><Link href="/quote" className="btn-outline-dark btn-sm">Request quote</Link></>} />
      {!user.mfaEnabled && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-l-4 border-brand-yellow bg-white px-5 py-4">
          <p className="text-[14px]"><b>Protect your account:</b> turn on two-step verification.</p>
          <Link href="/account/security" className="btn-dark btn-sm">Set up</Link>
        </div>
      )}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Stat label="Active shipments" value={active} tone="ink" href="/portal/shipments" />
        <Stat label="Delivered" value={delivered} href="/portal/shipments?status=DELIVERED" />
        <Stat label="Items in storage" value={stored} href="/portal/vault" />
        <Stat label={`Outstanding (${unpaid._count})`} value={money(unpaid._sum.totalCents ?? 0)} tone="yellow" href="/portal/invoices" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Recent shipments" className="xl:col-span-2" action={<Link href="/portal/shipments" className="text-[12px] underline">View all</Link>}>
          {recent.length ? (
            <ul className="divide-y divide-ink/10 -my-2">
              {recent.map((s) => (
                <li key={s.id}>
                  <Link href={`/portal/shipments/${s.trackingRef}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-paper-grey/60 -mx-2 px-2">
                    <div><p className="font-semibold text-[14px]">{s.trackingRef}</p><p className="text-[13px] text-mute">{s.originCity} → {s.destinationCity} · {METHOD_LABEL[s.method]}</p></div>
                    <div className="text-right"><StatusBadge status={s.status} /><p className="mt-1 text-[12px] text-mute">ETA {date(s.estimatedDelivery)}</p></div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty title="No shipments yet" text="Book a shipment or request a quotation to get started." action={<Link href="/portal/bookings/new" className="btn-dark btn-sm">Book a shipment</Link>} />}
        </Panel>
        <Panel title="Notifications" action={<Link href="/portal/notifications" className="text-[12px] underline">All</Link>}>
          {notes.length ? (
            <ul className="space-y-4">{notes.map((n) => (
              <li key={n.id} className="text-[14px]"><p className={n.readAt ? "" : "font-semibold"}>{n.title}</p><p className="text-[13px] text-mute">{n.body}</p></li>
            ))}</ul>
          ) : <p className="text-[14px] text-mute">You&apos;re all caught up.</p>}
        </Panel>
      </div>
      {announcements.length > 0 && (
        <div className="mt-6 space-y-3">
          {announcements.map((a) => <div key={a.id} className="border-l-4 border-ink bg-white px-5 py-4"><p className="font-semibold">{a.title}</p><p className="mt-1 text-[14px] text-ink/70">{a.body}</p></div>)}
        </div>
      )}
      {vids.length > 0 && (
        <div className="mt-6"><Panel title="Customer information videos"><div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{vids.map((v) => <VideoPlayer key={v.id} video={v} />)}</div></Panel></div>
      )}
    </>
  );
}
