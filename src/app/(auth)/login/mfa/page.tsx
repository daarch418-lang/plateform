import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { logout } from "../../actions";
import { MfaForm } from "./MfaForm";

export const metadata = { title: "Two-step verification" };

export default async function Mfa({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (!s.mfaPending) redirect("/portal");
  return (
    <>
      <span className="eyebrow">Two-step verification</span>
      <h1 className="mt-4 text-[36px] font-medium tracking-tight">Enter your code</h1>
      <p className="mt-3 text-[14px] text-ink/70">Open your authenticator app for {s.user.email}.</p>
      <div className="mt-8"><MfaForm next={(await searchParams).next} /></div>
      <form action={logout} className="mt-8"><button className="text-[13px] underline underline-offset-4">Cancel and sign out</button></form>
    </>
  );
}
