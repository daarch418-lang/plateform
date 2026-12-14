import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime } from "@/lib/format";
import { reviewAccess } from "../../_actions/vault";

async function noop() {
  "use server";
}

export default async function AccessRequests() {
  await requireStaff("vault.manage");
  const rows = await db.accessRequest.findMany({ orderBy: [{ status: "asc" }, { requestedFor: "asc" }], take: 200, include: { customer: { select: { accountNumber: true, companyName: true, user: { select: { name: true } } } }, inventory: { select: { reference: true, description: true } }, location: { select: { code: true } } } });
  return (
    <>
      <PageTitle title="Vault access requests" sub="Verify the visitor's photo ID against the approved name on arrival, then mark the visit completed." />
      {rows.length ? (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Reference</th><th>Customer</th><th>Visitor</th><th>When</th><th>Item / location</th><th>Purpose</th><th>Status</th><th>Review</th></tr></thead>
          <tbody>{rows.map((a) => (
            <tr key={a.id}>
              <td className="font-semibold">{a.reference}</td><td>{a.customer.companyName || a.customer.user.name}<span className="block text-[12px] text-mute">{a.customer.accountNumber}</span></td>
              <td>{a.visitorName}<span className="block text-[12px] text-mute">{a.visitorIdType}</span></td><td>{dateTime(a.requestedFor)}</td>
              <td className="text-[13px]">{a.inventory ? `${a.inventory.reference} — ${a.inventory.description}` : "General"}{a.location && <span className="block text-mute">{a.location.code}</span>}</td><td className="max-w-[200px] text-[13px]">{a.purpose}</td><td><StatusBadge status={a.status} /></td>
              <td>{["REQUESTED", "APPROVED"].includes(a.status) && (
                <form action={noop} className="grid gap-1.5 min-w-[180px]"><input type="hidden" name="id" value={a.id} /><input name="note" placeholder="Note" className="input h-8 text-[12px]" />
                  <div className="flex gap-1">{a.status === "REQUESTED" ? <><button formAction={reviewAccess.bind(null, "APPROVED")} className="btn-dark btn-sm h-8">Approve</button><button formAction={reviewAccess.bind(null, "DENIED")} className="btn-outline-dark btn-sm h-8">Deny</button></> : <button formAction={reviewAccess.bind(null, "COMPLETED")} className="btn-dark btn-sm h-8">Visit completed</button>}</div>
                </form>)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty title="No access requests" />}
    </>
  );
}
