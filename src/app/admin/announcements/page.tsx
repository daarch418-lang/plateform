import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { PageTitle, Panel } from "@/components/dash/ui";
import { date } from "@/lib/format";
import { toggleAnnouncement } from "../_actions/content";
import { AnnouncementForm } from "./Form";

export default async function Announcements() {
  await requireStaff("content.manage");
  const rows = await db.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageTitle title="Announcements" sub="Notices for the public site, customer portal or staff" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="New announcement"><AnnouncementForm /></Panel>
        <Panel title="All announcements">
          {rows.length ? <ul className="divide-y divide-ink/10 -my-2">{rows.map((a) => (
            <li key={a.id} className="py-3 text-[14px]"><div className="flex justify-between gap-3"><b>{a.title}</b><span className="text-[12px] text-mute">{a.audience.toLowerCase()} · {a.published ? `published ${date(a.publishedAt)}` : "draft"}</span></div><p className="text-ink/70">{a.body}</p>
              <form action={toggleAnnouncement.bind(null, "toggle")} className="mt-2 flex gap-2"><input type="hidden" name="id" value={a.id} /><button className="btn-outline-dark btn-sm">{a.published ? "Unpublish" : "Publish"}</button><button formAction={toggleAnnouncement.bind(null, "delete")} className="btn-outline-dark btn-sm">Delete</button></form></li>
          ))}</ul> : <p className="text-[14px] text-mute">None yet.</p>}
        </Panel>
      </div>
    </>
  );
}
