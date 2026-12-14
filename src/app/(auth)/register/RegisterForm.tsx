"use client";
import Link from "next/link";
import { useActionState } from "react";
import { register } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function RegisterForm() {
  const [state, action] = useActionState<FormState, FormData>(register, undefined);
  const e = state?.errors ?? {};
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" name="name" error={e.name}><input id="name" name="name" autoComplete="name" className="input" required /></Field>
      <Field label="Work email" name="email" error={e.email}><input id="email" name="email" type="email" autoComplete="email" className="input" required /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Company (optional)" name="companyName"><input id="companyName" name="companyName" autoComplete="organization" className="input" /></Field>
        <Field label="Phone (optional)" name="phone"><input id="phone" name="phone" type="tel" autoComplete="tel" className="input" /></Field>
      </div>
      <Field label="Password" name="password" error={e.password} hint="At least 12 characters, including a letter and a number."><input id="password" name="password" type="password" autoComplete="new-password" className="input" required minLength={12} /></Field>
      <label className="flex gap-3 text-[13px] text-ink/80">
        <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-ink" required />
        <span>I agree to the <Link href="/legal/terms" className="underline">Terms</Link> and <Link href="/legal/privacy" className="underline">Privacy Policy</Link>.</span>
      </label>
      {e.terms && <p className="error">{e.terms}</p>}
      <Submit className="btn-dark w-full" pendingText="Creating account…">Create account</Submit>
    </form>
  );
}
