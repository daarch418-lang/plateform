import Link from "next/link";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, METHOD_LABEL, money } from "@/lib/format";
import { respondToQuote } from "../actions";

export default async function Quotes() {
  const { customer, user } = await requireCustomer();
  const rows = await db.quotation.findMany({ where: { OR: [{ customerId: customer.id }, { customerId: null, contactEmail: user.email }] }, orderBy: { createdAt: "desc" }, include: { booking: true }, take: 100 });
  // Link any quotes submitted before sign-in with the same verified email.
  const orphan = rows.filter((r) => !r.customerId).map((r) => r.id);
  if (orphan.length) await db.quotation.updateMany({ where: { id: { in: orphan } }, data: { customerId: customer.id } });
  return (
    <>
      <PageTitle title="Quotations" sub="Requests and written quotations" actions={<Link href="/quote" className="btn-yellow btn-sm">Request a quote</Link>} />
      {rows.length ? (
        <div className="space-y-4">
          {rows.map((q) => (
            <div key={q.id} className="bg-white border border-ink/10 p-5 grid gap-4 md:grid-cols-12 md:items-center">
              <div className="md:col-span-5"><p className="font-semibold">{q.reference} <StatusBadge status={q.status} /></p><p className="text-[13px] text-mute mt-1">{q.originCity}, {q.originCountry} → {q.destinationCity}, {q.destinationCountry} · {METHOD_LABEL[q.method]}</p></div>
              <div className="md:col-span-3 text-[14px]">{q.quotedAmountCents != null ? <><p className="text-[20px] font-semibold">{money(q.quotedAmountCents)}</p><p className="text-[12px] text-mute">Valid until {date(q.validUntil)}</p></> : <p className="text-mute">Awaiting quotation</p>}</div>
              <div className="md:col-span-4 flex flex-wrap gap-2 md:justify-end">
                {q.status === "QUOTED" && (
                  <form className="flex gap-2">
                    <input type="hidden" name="id" value={q.id} />
                    <button formAction={respondToQuote.bind(null, "accept")} className="btn-dark btn-sm">Accept &amp; book</button>
                    <button formAction={respondToQuote.bind(null, "decline")} className="btn-outline-dark btn-sm">Decline</button>
                  </form>
                )}
                {q.status === "ACCEPTED" && !q.booking && <Link href={`/portal/bookings/new?quote=${q.id}`} className="btn-yellow btn-sm">Complete booking</Link>}
              </div>
              {q.responseNote && <p className="md:col-span-12 text-[14px] bg-paper-grey px-4 py-3">{q.responseNote}</p>}
            </div>
          ))}
        </div>
      ) : <Empty title="No quotations yet" action={<Link href="/quote" className="btn-dark btn-sm">Request a quote</Link>} />}
    </>
  );
}
