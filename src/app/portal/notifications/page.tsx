import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { dateTime } from "@/lib/format";
import { markAllRead } from "../actions";
import Link from "next/link";

export default async function Notifications() {
  const { user } = await requireCustomer();
  const rows = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageTitle title="Notifications" actions={rows.some((r) => !r.readAt) && <form action={markAllRead}><button className="btn-outline-dark btn-sm">Mark all as read</button></form>} />
      {rows.length ? <ul className="bg-white border border-ink/10 divide-y divide-ink/10">{rows.map((n) => (
        <li key={n.id} className="px-5 py-4 flex gap-4">
          <span className={`mt-2 h-2 w-2 shrink-0 ${n.readAt ? "bg-transparent" : "bg-brand-yellow"}`} />
          <div className="flex-1"><p className={n.readAt ? "" : "font-semibold"}>{n.title}</p><p className="text-[14px] text-ink/70">{n.body}</p><p className="mt-1 text-[12px] text-mute">{dateTime(n.createdAt)}</p></div>
          {n.link && <Link href={n.link} className="text-[13px] underline self-center">Open</Link>}
        </li>
      ))}</ul> : <Empty title="No notifications" />}
    </>
  );
}
