"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" name="email"><input id="email" name="email" type="email" autoComplete="username" className="input" required /></Field>
      <Field label="Password" name="password"><input id="password" name="password" type="password" autoComplete="current-password" className="input" required /></Field>
      <div className="flex items-center justify-between">
        <Submit className="btn-dark" pendingText="Signing in…">Sign in</Submit>
        <Link href="/forgot-password" className="text-[13px] underline underline-offset-4">Forgot password?</Link>
      </div>
    </form>
  );
}
