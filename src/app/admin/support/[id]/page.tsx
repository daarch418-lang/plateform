import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Panel, DL } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime } from "@/lib/format";
import { staffReply } from "../../_actions/support";

export default async function AdminTicket({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("support.manage");
  const t = await db.supportTicket.findUnique({ where: { id: (await params).id }, include: { customer: { include: { user: { select: { name: true, email: true } } } }, messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true, role: true } } } }, assignedTo: { select: { name: true } } } });
  if (!t) notFound();
  return (
    <>
      <PageTitle title={t.subject} sub={<><Link href="/admin/support" className="underline">← Support</Link> · {t.reference}</>} actions={<><StatusBadge status={t.priority} /><StatusBadge status={t.status} /></>} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-3">
          {t.messages.map((m) => (
            <div key={m.id} className={`p-5 ${m.internal ? "bg-brand-yellow/30 border border-brand-yellow" : m.author && m.author.role !== "CUSTOMER" ? "bg-ink text-white" : "bg-white border border-ink/10"}`}>
              <p className="text-[12px] opacity-70">{m.internal ? "Internal note · " : ""}{m.author?.name ?? t.contactName ?? "Visitor"} · {dateTime(m.createdAt)}</p>
              <p className="mt-2 whitespace-pre-line text-[15px]">{m.body}</p>
            </div>
          ))}
          <form action={staffReply} className="bg-white border border-ink/10 p-5 grid gap-3">
            <input type="hidden" name="id" value={t.id} />
            <label htmlFor="body" className="label">Reply</label>
            <textarea id="body" name="body" rows={5} className="input" maxLength={5000} />
            <div className="flex flex-wrap items-center gap-3 text-[13px]">
              <label className="flex items-center gap-2"><input type="checkbox" name="internal" className="accent-ink" /> Internal note (not sent)</label>
              <select name="status" className="input h-9 w-auto text-[12px]" defaultValue=""><option value="">Status: awaiting customer</option><option value="OPEN">Open</option><option value="RESOLVED">Resolved</option><option value="CLOSED">Closed</option></select>
              <select name="priority" className="input h-9 w-auto text-[12px]" defaultValue={t.priority}>{["LOW", "NORMAL", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}</select>
              <button className="btn-dark btn-sm">Send</button>
            </div>
          </form>
        </div>
        <Panel title="Requester"><DL items={t.customer ? [["Customer", <Link key="c" className="underline" href={`/admin/customers/${t.customerId}`}>{t.customer.user.name}</Link>], ["Email", t.customer.user.email], ["Account", t.customer.accountNumber], ["Category", t.category], ["Assigned", t.assignedTo?.name]] : [["Name", t.contactName], ["Email", t.contactEmail], ["Phone", t.contactPhone], ["Source", "Website contact form"], ["Category", t.category]]} /></Panel>
      </div>
    </>
  );
}
