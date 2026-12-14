"use client";
import { useActionState } from "react";
import { resendVerification } from "../actions";
import { FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function ResendButton() {
  const [state, action] = useActionState<FormState, FormData>(async () => resendVerification(), undefined);
  return <form action={action}><FormMessage state={state} /><Submit className="btn-outline-dark" pendingText="Sending…">Resend email</Submit></form>;
}
