import Link from "next/link";
import type { Prisma, ShipmentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Empty, Pager } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, METHOD_LABEL, STATUS_LABEL } from "@/lib/format";

const SIZE = 25;

export default async function AdminShipments({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const { user } = await requireStaff("shipments.view");
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const status = sp.status && sp.status in STATUS_LABEL ? (sp.status as ShipmentStatus) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.ShipmentWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ trackingRef: { contains: q, mode: "insensitive" } }, { destinationCity: { contains: q, mode: "insensitive" } }, { originCity: { contains: q, mode: "insensitive" } }, { customer: { companyName: { contains: q, mode: "insensitive" } } }, { customer: { user: { name: { contains: q, mode: "insensitive" } } } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    db.shipment.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { customer: { select: { accountNumber: true, companyName: true, user: { select: { name: true } } } } } }),
    db.shipment.count({ where }),
  ]);
  const qs = new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}) }).toString();
  return (
    <>
      <PageTitle title="Shipments" sub={`${total} shipments`} actions={can(user.role, "shipments.manage") && <Link href="/admin/shipments/new" className="btn-yellow btn-sm">New shipment</Link>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search reference, city, customer…" className="input h-10 max-w-sm text-[13px]" />
        <select name="status" defaultValue={status ?? ""} className="input h-10 max-w-[220px] text-[13px]"><option value="">All statuses</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn-dark btn-sm h-10">Search</button>
      </form>
      {rows.length ? (
        <>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Reference</th><th>Customer</th><th>Route</th><th>Mode</th><th>ETA</th><th>Status</th></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}>
                <td><Link href={`/admin/shipments/${s.id}`} className="font-semibold hover:underline">{s.trackingRef}</Link></td>
                <td>{s.customer.companyName || s.customer.user.name}<span className="block text-[12px] text-mute">{s.customer.accountNumber}</span></td>
                <td>{s.originCity} → {s.destinationCity}</td><td>{METHOD_LABEL[s.method]}</td><td>{date(s.estimatedDelivery)}</td><td><StatusBadge status={s.status} /></td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pager page={page} total={total} size={SIZE} base={`/admin/shipments${qs ? `?${qs}` : ""}`} />
        </>
      ) : <Empty title="No shipments found" text={q || status ? "Try a different search." : "Create a shipment from a confirmed booking or directly for a customer."} />}
    </>
  );
}
