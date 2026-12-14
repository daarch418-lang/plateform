"use client";
import { useActionState } from "react";
import { inviteEmployee } from "../_actions/people";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function InviteForm({ roles }: { roles: { key: string; name: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(inviteEmployee, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <Field label="Full name" name="name"><input id="name" name="name" className="input" required /></Field>
      <Field label="Work email" name="email"><input id="email" name="email" type="email" className="input" required /></Field>
      <Field label="Job title" name="title"><input id="title" name="title" className="input" required /></Field>
      <Field label="Department" name="department"><input id="department" name="department" className="input" /></Field>
      <div className="sm:col-span-2"><Field label="Role" name="role"><select id="role" name="role" className="input">{roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></Field></div>
      <div className="sm:col-span-2"><Submit pendingText="Sending…">Send invitation</Submit></div>
    </form>
  );
}
