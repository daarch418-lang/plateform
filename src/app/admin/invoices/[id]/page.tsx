import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageTitle, Panel, DL } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { date, dateTime, humanize, money } from "@/lib/format";
import { setInvoiceStatus } from "../../_actions/finance";
import { OfflinePaymentForm } from "./Forms";

export default async function AdminInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireStaff("invoices.view");
  const inv = await db.invoice.findUnique({ where: { id: (await params).id }, include: { lines: true, payments: { orderBy: { createdAt: "desc" } }, customer: { include: { user: { select: { name: true, email: true } } } }, shipment: true, reservation: true } });
  if (!inv) notFound();
  const manage = can(user.role, "invoices.manage");
  return (
    <>
      <PageTitle title={inv.number} sub={<><Link href="/admin/invoices" className="underline">← Invoices</Link> · {humanize(inv.kind)}</>}
        actions={<>
          <StatusBadge status={inv.status} />
          {manage && inv.status === "DRAFT" && <form action={setInvoiceStatus.bind(null, "ISSUED")}><input type="hidden" name="id" value={inv.id} /><button className="btn-yellow btn-sm">Issue to customer</button></form>}
          {manage && ["DRAFT", "ISSUED"].includes(inv.status) && <form action={setInvoiceStatus.bind(null, "VOID")} className="flex gap-2"><input type="hidden" name="id" value={inv.id} /><input name="reason" required placeholder="Void reason" className="input h-9 w-36 text-[12px]" /><button className="btn-outline-dark btn-sm">Void</button></form>}
        </>} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Line items" className="xl:col-span-2">
          <table className="w-full text-[14px]"><thead><tr className="text-left text-[11px] uppercase text-mute"><th className="pb-2">Description</th><th className="pb-2 text-right">Qty</th><th className="pb-2 text-right">Unit</th><th className="pb-2 text-right">Amount</th></tr></thead>
            <tbody>{inv.lines.map((l) => <tr key={l.id} className="border-t border-ink/10"><td className="py-2">{l.description}</td><td className="py-2 text-right">{Number(l.quantity)}</td><td className="py-2 text-right">{money(l.unitCents)}</td><td className="py-2 text-right">{money(l.totalCents)}</td></tr>)}</tbody></table>
          <div className="mt-4 ml-auto max-w-xs space-y-1 text-[14px]"><div className="flex justify-between"><span>Subtotal</span><span>{money(inv.subtotalCents)}</span></div><div className="flex justify-between"><span>Tax</span><span>{money(inv.taxCents)}</span></div><div className="flex justify-between border-t border-ink pt-1 font-semibold"><span>Total</span><span>{money(inv.totalCents)}</span></div></div>
          {inv.notes && <p className="mt-6 text-[13px] text-mute whitespace-pre-line">{inv.notes}</p>}
        </Panel>
        <div className="space-y-6">
          <Panel title="Details"><DL items={[["Customer", <Link key="c" href={`/admin/customers/${inv.customerId}`} className="underline">{inv.customer.companyName || inv.customer.user.name}</Link>], ["Email", inv.customer.user.email], ["Issued", date(inv.issuedAt)], ["Due", date(inv.dueAt)], ["Paid", date(inv.paidAt)], ["Shipment", inv.shipment ? <Link key="s" href={`/admin/shipments/${inv.shipment.id}`} className="underline">{inv.shipment.trackingRef}</Link> : "—"], ["Reservation", inv.reservation?.reference]]} /></Panel>
          <Panel title="Payments">
            {inv.payments.length ? <ul className="space-y-2 text-[13px]">{inv.payments.map((p) => <li key={p.id}><StatusBadge status={p.status} /> {money(p.amountCents)} · {p.provider} · {dateTime(p.updatedAt)}<span className="block text-mute break-all">{p.providerRef}</span></li>)}</ul> : <p className="text-[14px] text-mute">No payments.</p>}
            {manage && inv.status === "ISSUED" && <div className="mt-6 border-t border-ink/10 pt-4"><OfflinePaymentForm id={inv.id} /></div>}
          </Panel>
        </div>
      </div>
    </>
  );
}
