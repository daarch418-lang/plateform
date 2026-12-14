import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Panel, Stat } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BarList, MonthlyBars } from "@/components/dash/Charts";
import { dateTime, METHOD_LABEL, money, STATUS_LABEL } from "@/lib/format";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { user } = await requireStaff();
  const denied = (await searchParams).denied;
  const now = new Date();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

  const [active, deliveredMonth, customers, stored, outstanding, byStatus, byMethod, monthly, revenue, events] = await Promise.all([
    db.shipment.count({ where: { status: { notIn: ["DELIVERED", "CANCELLED"] } } }),
    db.shipment.count({ where: { status: "DELIVERED", deliveredAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } } }),
    db.customer.count(),
    db.vaultInventory.count({ where: { status: "IN_STORAGE" } }),
    db.invoice.aggregate({ where: { status: "ISSUED" }, _sum: { totalCents: true } }),
    db.shipment.groupBy({ by: ["status"], _count: true }),
    db.shipment.groupBy({ by: ["method"], _count: true }),
    db.$queryRaw<{ m: Date; n: bigint }[]>`SELECT date_trunc('month', "bookingDate") m, count(*) n FROM "Shipment" WHERE "bookingDate" >= ${since} GROUP BY 1 ORDER BY 1`,
    can(user.role, "invoices.view") ? db.$queryRaw<{ m: Date; n: bigint }[]>`SELECT date_trunc('month', "paidAt") m, sum("totalCents") n FROM "Invoice" WHERE status = 'PAID' AND "paidAt" >= ${since} GROUP BY 1 ORDER BY 1` : Promise.resolve([]),
    db.trackingEvent.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { shipment: { select: { id: true, trackingRef: true } }, createdBy: { select: { name: true } } } }),
  ]);

  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + i, 1)));
  const key = (d: Date) => new Date(d).toISOString().slice(0, 7);
  const series = (rows: { m: Date; n: bigint }[]) => months.map((d) => ({ label: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), value: Number(rows.find((r) => key(r.m) === key(d))?.n ?? 0) }));

  return (
    <>
      <PageTitle title="Operations overview" sub={`Signed in as ${user.name}`} actions={can(user.role, "shipments.manage") && <Link href="/admin/shipments/new" className="btn-yellow btn-sm">New shipment</Link>} />
      {denied && <p className="mb-6 border-l-4 border-red-700 bg-red-50 px-4 py-3 text-[14px]">Your role does not have access to that area. The attempt has been logged.</p>}
      <div className="grid gap-4 grid-cols-2 xl:grid-cols-5">
        <Stat label="Active shipments" value={active} tone="ink" href="/admin/shipments" />
        <Stat label="Delivered this month" value={deliveredMonth} />
        <Stat label="Customers" value={customers} href="/admin/customers" />
        <Stat label="Items in storage" value={stored} href="/admin/vault" />
        <Stat label="Outstanding invoices" value={can(user.role, "invoices.view") ? money(outstanding._sum.totalCents ?? 0) : "—"} tone="yellow" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Shipments booked — last 6 months" className="xl:col-span-2"><MonthlyBars data={series(monthly)} /></Panel>
        <Panel title="By transport mode"><BarList data={byMethod.map((m) => ({ label: METHOD_LABEL[m.method], value: m._count }))} /></Panel>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Shipments by status"><BarList data={byStatus.map((s) => ({ label: STATUS_LABEL[s.status], value: s._count }))} /></Panel>
        {can(user.role, "invoices.view") && <Panel title="Payments received — last 6 months"><MonthlyBars data={series(revenue)} format="money" /></Panel>}
        <Panel title="Latest tracking updates" className={can(user.role, "invoices.view") ? "" : "xl:col-span-2"}>
          {events.length ? <ul className="space-y-3 text-[13px]">{events.map((e) => (
            <li key={e.id}><Link href={`/admin/shipments/${e.shipment.id}`} className="font-semibold hover:underline">{e.shipment.trackingRef}</Link> <StatusBadge status={e.status} /><p className="text-mute">{e.location} · {dateTime(e.createdAt)} · {e.createdBy.name}</p></li>
          ))}</ul> : <p className="text-[14px] text-mute">No tracking updates yet.</p>}
        </Panel>
      </div>
    </>
  );
}
