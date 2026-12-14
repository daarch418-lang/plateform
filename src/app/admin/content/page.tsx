import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getAbout, getProfile } from "@/lib/settings";
import { PageTitle, Panel } from "@/components/dash/ui";
import { toggleTestimonial } from "../_actions/content";
import { AboutForm, ProfileForm, TestimonialForm } from "./Forms";

export default async function Content() {
  const { user } = await requireStaff("content.manage");
  const [p, a, testimonials] = await Promise.all([getProfile(), getAbout(), db.testimonial.findMany({ orderBy: { createdAt: "desc" } })]);
  return (
    <>
      <PageTitle title="Website content" sub="Changes go live immediately and are recorded in the audit log." />
      <div className="space-y-6 max-w-5xl">
        <Panel title="Company profile & contact details">{!can(user.role, "settings.manage") && <p className="mb-4 text-[13px] text-mute">Only a Super Administrator can change company details.</p>}<ProfileForm p={p} canEdit={can(user.role, "settings.manage")} /></Panel>
        <Panel title="About page & homepage sections"><AboutForm a={a} /></Panel>
        <Panel title="Testimonials">
          {testimonials.length > 0 && <ul className="mb-6 divide-y divide-ink/10">{testimonials.map((t) => (
            <li key={t.id} className="flex flex-wrap justify-between gap-3 py-3 text-[14px]"><span>“{t.quote}” — <b>{t.author}</b>{t.company && `, ${t.company}`}</span>
              <form action={toggleTestimonial.bind(null, "toggle")} className="flex gap-2"><input type="hidden" name="id" value={t.id} /><button className="btn-outline-dark btn-sm">{t.published ? "Unpublish" : "Publish"}</button><button formAction={toggleTestimonial.bind(null, "delete")} className="btn-outline-dark btn-sm">Delete</button></form></li>
          ))}</ul>}
          <TestimonialForm />
        </Panel>
      </div>
    </>
  );
}
