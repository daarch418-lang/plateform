import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, humanize } from "@/lib/format";
import { reviewReservation } from "../../_actions/vault";

const NEXT: Record<string, string[]> = { REQUESTED: ["APPROVED", "REJECTED"], APPROVED: ["ACTIVE", "REJECTED"], ACTIVE: ["ENDED"] };

async function noop() {
  "use server";
}

export default async function Reservations() {
  await requireStaff("vault.manage");
  const [rows, locations] = await Promise.all([
    db.storageReservation.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200, include: { customer: { select: { id: true, accountNumber: true, companyName: true, user: { select: { name: true } } } }, location: true } }),
    db.vaultLocation.findMany({ where: { active: true }, orderBy: { code: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="Storage reservations" />
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>Customer</th><th>Type</th><th>Period</th><th>Description</th><th>Status</th><th>Review</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}>
              <td className="font-semibold">{r.reference}</td><td><Link className="underline" href={`/admin/customers/${r.customer.id}`}>{r.customer.companyName || r.customer.user.name}</Link></td><td>{humanize(r.storageType)}</td>
              <td>{date(r.startDate)} – {r.endDate ? date(r.endDate) : "open"}</td><td className="max-w-[260px] text-[13px]">{r.description}{r.location && <span className="block text-mute">Location: {r.location.code}</span>}</td><td><StatusBadge status={r.status} /></td>
              <td>{NEXT[r.status] && (
                <form action={noop} className="grid gap-1.5 min-w-[200px]"><input type="hidden" name="id" value={r.id} />
                  {r.status === "REQUESTED" && <select name="locationId" className="input h-8 text-[12px]"><option value="">Assign location…</option>{locations.filter((l) => l.type === r.storageType).map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}</select>}
                  <input name="note" placeholder="Note to customer" className="input h-8 text-[12px]" />
                  <div className="flex gap-1">{NEXT[r.status].map((s) => <button key={s} formAction={reviewReservation.bind(null, s as "APPROVED")} className={s === "REJECTED" ? "btn-outline-dark btn-sm h-8" : "btn-dark btn-sm h-8"}>{humanize(s)}</button>)}</div>
                </form>)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No reservations" />}
    </>
  );
}
