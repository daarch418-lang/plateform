import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Empty, Pager } from "@/components/dash/ui";
import { date } from "@/lib/format";

const SIZE = 25;

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireStaff("customers.view");
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.CustomerWhereInput = q ? { OR: [{ accountNumber: { contains: q, mode: "insensitive" } }, { companyName: { contains: q, mode: "insensitive" } }, { user: { name: { contains: q, mode: "insensitive" } } }, { user: { email: { contains: q, mode: "insensitive" } } }] } : {};
  const [rows, total] = await Promise.all([
    db.customer.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { user: { select: { name: true, email: true, emailVerifiedAt: true, mfaEnabled: true, disabledAt: true, lockedUntil: true, lastLoginAt: true } }, _count: { select: { shipments: true, inventory: true } } } }),
    db.customer.count({ where }),
  ]);
  return (
    <>
      <PageTitle title="Customers" sub={`${total} registered accounts`} />
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search name, email, company, account…" className="input h-10 max-w-sm text-[13px]" /><button className="btn-dark btn-sm h-10">Search</button></form>
      {rows.length ? (
        <>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Account</th><th>Customer</th><th>Email</th><th>Shipments</th><th>Stored items</th><th>Registered</th><th>Last sign-in</th><th>Status</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.id}><td><Link className="font-semibold hover:underline" href={`/admin/customers/${c.id}`}>{c.accountNumber}</Link></td><td>{c.user.name}<span className="block text-[12px] text-mute">{c.companyName}</span></td><td>{c.user.email}</td><td>{c._count.shipments}</td><td>{c._count.inventory}</td><td>{date(c.createdAt)}</td><td>{date(c.user.lastLoginAt)}</td>
                <td className="space-x-1">{c.user.disabledAt ? <span className="badge bg-red-100 text-red-800">Disabled</span> : c.user.lockedUntil && c.user.lockedUntil > new Date() ? <span className="badge bg-orange-100 text-orange-900">Locked</span> : !c.user.emailVerifiedAt ? <span className="badge bg-paper-grey">Unverified</span> : <span className="badge bg-ink text-white">Active</span>}{c.user.mfaEnabled && <span className="badge bg-brand-yellow">MFA</span>}</td></tr>
            ))}</tbody>
          </table></div>
          <Pager page={page} total={total} size={SIZE} base={`/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`} />
        </>
      ) : <Empty title="No customers found" />}
    </>
  );
}
