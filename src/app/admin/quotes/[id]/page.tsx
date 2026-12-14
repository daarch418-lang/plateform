import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Panel, DL } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, dateTime, lbs, METHOD_LABEL } from "@/lib/format";
import { serviceBySlug } from "@/lib/content";
import { QuoteResponse } from "./Form";
import { respondQuote } from "../../_actions/shipping";

export default async function AdminQuote({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("quotes.manage");
  const q = await db.quotation.findUnique({ where: { id: (await params).id }, include: { customer: { select: { id: true, accountNumber: true } }, booking: true } });
  if (!q) notFound();
  const decline = async (fd: FormData) => { "use server"; await respondQuote(undefined, fd); };
  return (
    <>
      <PageTitle title={q.reference} sub={<><Link href="/admin/quotes" className="underline">← Quotations</Link> · received {dateTime(q.createdAt)}</>} actions={<StatusBadge status={q.status} />} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Request">
          <DL items={[["Contact", q.contactName], ["Email", q.contactEmail], ["Phone", q.contactPhone], ["Company", q.companyName], ["Account", q.customer ? <Link key="c" className="underline" href={`/admin/customers/${q.customer.id}`}>{q.customer.accountNumber}</Link> : "No account yet"],
            ["Mode", METHOD_LABEL[q.method]], ["Service", q.serviceSlug ? serviceBySlug(q.serviceSlug)?.title : "—"], ["Origin", `${q.originCity}, ${q.originCountry}`], ["Destination", `${q.destinationCity}, ${q.destinationCountry}`],
            ["Weight", lbs(q.weightLbs)], ["Dimensions", q.dimensions], ["Ready date", date(q.readyDate)], ["Cargo", q.cargoDescription], ["Booking", q.booking?.reference]]} />
        </Panel>
        <Panel title="Respond">
          {["NEW", "REVIEWING", "QUOTED"].includes(q.status) ? (
            <>
              <QuoteResponse id={q.id} amount={q.quotedAmountCents != null ? (q.quotedAmountCents / 100).toFixed(2) : undefined} validUntil={q.validUntil?.toISOString().slice(0, 10)} note={q.responseNote ?? undefined} />
              <div className="mt-4 flex gap-2 border-t border-ink/10 pt-4">
                <form action={decline}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="status" value="REVIEWING" /><button className="btn-outline-dark btn-sm">Mark as reviewing</button></form>
                <form action={decline}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="status" value="DECLINED" /><button className="btn-outline-dark btn-sm">Decline request</button></form>
              </div>
            </>
          ) : <p className="text-[14px] text-mute">This quotation is {q.status.toLowerCase()} and can no longer be changed.</p>}
        </Panel>
      </div>
    </>
  );
}
