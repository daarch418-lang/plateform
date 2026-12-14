import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle } from "@/components/dash/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime } from "@/lib/format";
import { replyTicket } from "../../actions";

export default async function Ticket({ params }: { params: Promise<{ id: string }> }) {
  const { customer, user } = await requireCustomer();
  const t = await db.supportTicket.findFirst({
    where: { id: (await params).id, customerId: customer.id },
    include: { messages: { where: { internal: false }, orderBy: { createdAt: "asc" }, include: { author: { select: { id: true, name: true, role: true } } } } },
  });
  if (!t) notFound();
  return (
    <>
      <PageTitle title={t.subject} sub={<><Link href="/portal/support" className="underline">← Support</Link> · {t.reference} · {t.category}</>} actions={<StatusBadge status={t.status} />} />
      <div className="max-w-3xl space-y-4">
        {t.messages.map((m) => {
          const mine = m.author?.id === user.id;
          return (
            <div key={m.id} className={`p-5 ${mine ? "bg-white border border-ink/10" : "bg-ink text-white"}`}>
              <p className={`text-[12px] ${mine ? "text-mute" : "text-white/60"}`}>{mine ? "You" : `${m.author?.name ?? "Support team"} · Support`} · {dateTime(m.createdAt)}</p>
              <p className="mt-2 whitespace-pre-line text-[15px]">{m.body}</p>
            </div>
          );
        })}
        {t.status !== "CLOSED" ? (
          <form action={replyTicket} className="bg-white border border-ink/10 p-5 space-y-4">
            <input type="hidden" name="id" value={t.id} />
            <label htmlFor="body" className="label">Reply</label>
            <textarea id="body" name="body" rows={4} className="input" required maxLength={5000} />
            <button className="btn-dark btn-sm">Send reply</button>
          </form>
        ) : <p className="text-[14px] text-mute">This request is closed. <Link href="/portal/support/new" className="underline">Open a new one</Link> if you need more help.</p>}
      </div>
    </>
  );
}
