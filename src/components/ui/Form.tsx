"use client";
import { useFormStatus } from "react-dom";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | undefined;

export function Submit({ children, className = "btn-dark", pendingText = "Please wait…" }: { children: React.ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending} aria-busy={pending}>{pending ? pendingText : children}</button>;
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.message) return null;
  return (
    <div role={state.ok ? "status" : "alert"} className={`mb-6 border-l-4 px-4 py-3 text-[14px] ${state.ok ? "border-ink bg-brand-yellow/30" : "border-red-700 bg-red-50 text-red-900"}`}>
      {state.message}
    </div>
  );
}

export function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      {children}
      {error ? <p className="error" id={`${name}-error`}>{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
