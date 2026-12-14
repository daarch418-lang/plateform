import Link from "next/link";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Empty } from "@/components/dash/ui";
import { dateTime } from "@/lib/format";

async function markRead() {
  "use server";
  const { user } = await requireStaff();
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/admin", "layout");
}

export default async function StaffNotifications() {
  const { user } = await requireStaff();
  const [rows, staffNews] = await Promise.all([
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.announcement.findMany({ where: { audience: "STAFF", published: true }, orderBy: { publishedAt: "desc" }, take: 5 }),
  ]);
  return (
    <>
      <PageTitle title="Notifications" actions={<form action={markRead}><button className="btn-outline-dark btn-sm">Mark all read</button></form>} />
      {staffNews.map((a) => <div key={a.id} className="mb-3 border-l-4 border-brand-yellow bg-white px-5 py-3"><b>{a.title}</b><p className="text-[14px] text-ink/70">{a.body}</p></div>)}
      {rows.length ? <ul className="bg-white border border-ink/10 divide-y divide-ink/10">{rows.map((n) => (
        <li key={n.id} className="px-5 py-3 flex gap-4"><span className={`mt-2 h-2 w-2 shrink-0 ${n.readAt ? "" : "bg-brand-yellow"}`} /><div className="flex-1"><p className={n.readAt ? "" : "font-semibold"}>{n.title}</p><p className="text-[13px] text-ink/70">{n.body}</p><p className="text-[12px] text-mute">{dateTime(n.createdAt)}</p></div>{n.link && <Link href={n.link} className="text-[13px] underline self-center">Open</Link>}</li>
      ))}</ul> : <Empty title="No notifications" />}
    </>
  );
}
