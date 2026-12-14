"use client";
import { useActionState } from "react";
import { saveAnnouncement } from "../_actions/content";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function AnnouncementForm() {
  const [state, action] = useActionState<FormState, FormData>(saveAnnouncement, undefined);
  return (
    <form action={action} className="grid gap-4">
      <FormMessage state={state} />
      <Field label="Title" name="title"><input id="title" name="title" className="input" required /></Field>
      <Field label="Message" name="body"><textarea id="body" name="body" rows={3} className="input" required /></Field>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Audience" name="audience"><select id="audience" name="audience" className="input"><option value="CUSTOMERS">Customers (portal)</option><option value="PUBLIC">Public website</option><option value="STAFF">Staff</option></select></Field>
        <label className="flex items-center gap-2 text-[13px] h-12"><input type="checkbox" name="publish" className="accent-ink" /> Publish now</label>
      </div>
      <div><Submit pendingText="Saving…">Save announcement</Submit></div>
    </form>
  );
}
