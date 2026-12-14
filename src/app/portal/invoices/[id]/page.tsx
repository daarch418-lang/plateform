import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { getProfile, fullAddress } from "@/lib/settings";
import { paymentsEnabled } from "@/lib/stripe";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PrintButton } from "@/components/dash/PrintButton";
import { date, dateTime, humanize, money } from "@/lib/format";
import { payInvoice } from "../../actions";

export default async function InvoiceView({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { customer, user } = await requireCustomer();
  const inv = await db.invoice.findFirst({
    where: { id: (await params).id, customerId: customer.id, status: { not: "DRAFT" } },
    include: { lines: true, payments: { where: { status: "SUCCEEDED" } }, shipment: true, reservation: true },
  });
  if (!inv) notFound();
  const p = await getProfile();
  const paidNow = (await searchParams).paid;
  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/portal/invoices" className="text-[13px] underline">← All invoices</Link>
        <div className="flex gap-2">
          <PrintButton label={inv.status === "PAID" ? "Download receipt (PDF)" : "Download invoice (PDF)"} />
          {inv.status === "ISSUED" && paymentsEnabled() && <form action={payInvoice}><input type="hidden" name="id" value={inv.id} /><button className="btn-yellow btn-sm">Pay {money(inv.totalCents)} online</button></form>}
        </div>
      </div>
      {paidNow && inv.status !== "PAID" && <p className="no-print mb-6 border-l-4 border-ink bg-brand-yellow/30 px-4 py-3 text-[14px]">Thank you. Your payment is being confirmed by our payment provider — this page will show Paid shortly.</p>}
      {inv.status === "ISSUED" && !paymentsEnabled() && <p className="no-print mb-6 bg-white border border-ink/10 px-4 py-3 text-[14px]">Online payment is not available yet. Please use the payment instructions on this invoice or contact our finance team.</p>}
      <article className="bg-white border border-ink/10 p-6 sm:p-10 max-w-4xl print:border-0 print:p-0">
        <header className="flex flex-wrap justify-between gap-6 border-b border-ink pb-8">
          <div>
            <p className="text-[22px] font-bold tracking-tight">{p.legalName || p.brandName}</p>
            {p.addressLine1 && <p className="mt-1 text-[13px] text-mute max-w-xs">{fullAddress(p)}</p>}
            {p.email && <p className="text-[13px] text-mute">{p.email}</p>}
          </div>
          <div className="text-right">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-mute">{inv.status === "PAID" ? "Paid invoice / receipt" : "Invoice"}</p>
            <p className="text-[24px] font-semibold">{inv.number}</p>
            <div className="mt-1"><StatusBadge status={inv.status} /></div>
          </div>
        </header>
        <section className="grid gap-6 py-8 sm:grid-cols-3 text-[14px]">
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">Bill to</p><p className="mt-1 font-semibold">{customer.companyName || user.name}</p><p className="text-mute">Account {customer.accountNumber}</p>
            {customer.addressLine1 && <p className="text-mute">{[customer.addressLine1, customer.city, customer.state, customer.postalCode].filter(Boolean).join(", ")}</p>}</div>
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">Issued</p><p className="mt-1">{date(inv.issuedAt)}</p><p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">Due</p><p className="mt-1">{date(inv.dueAt)}</p></div>
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">Relates to</p><p className="mt-1">{humanize(inv.kind)}{inv.shipment ? ` · ${inv.shipment.trackingRef}` : ""}{inv.reservation ? ` · ${inv.reservation.reference}` : ""}</p></div>
        </section>
        <table className="w-full text-[14px]">
          <thead><tr className="border-b border-ink/20 text-left text-[11px] uppercase tracking-[0.06em] text-mute"><th className="py-2">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Unit</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>{inv.lines.map((l) => <tr key={l.id} className="border-b border-ink/10"><td className="py-3">{l.description}</td><td className="py-3 text-right">{Number(l.quantity)}</td><td className="py-3 text-right">{money(l.unitCents)}</td><td className="py-3 text-right">{money(l.totalCents)}</td></tr>)}</tbody>
        </table>
        <div className="ml-auto mt-6 w-full max-w-xs space-y-2 text-[14px]">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(inv.subtotalCents)}</span></div>
          <div className="flex justify-between"><span>Tax</span><span>{money(inv.taxCents)}</span></div>
          <div className="flex justify-between border-t border-ink pt-2 text-[18px] font-semibold"><span>Total ({inv.currency})</span><span>{money(inv.totalCents, inv.currency)}</span></div>
        </div>
        {inv.payments.length > 0 && (
          <section className="mt-10 border-t border-ink/10 pt-6 text-[13px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">Payments received</p>
            {inv.payments.map((pm) => <p key={pm.id} className="mt-2">{money(pm.amountCents)} · {dateTime(pm.updatedAt)} · Ref {pm.providerRef.slice(-12)}{pm.receiptUrl && <> · <a href={pm.receiptUrl} className="underline no-print" target="_blank" rel="noopener noreferrer">Processor receipt</a></>}</p>)}
          </section>
        )}
        {inv.notes && <p className="mt-8 text-[13px] text-mute whitespace-pre-line">{inv.notes}</p>}
      </article>
    </>
  );
}
