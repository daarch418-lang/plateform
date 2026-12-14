import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { logout } from "../actions";
import { ResendButton } from "./Resend";

export const metadata = { title: "Verify your email" };

export default async function VerifyEmail() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.user.emailVerifiedAt) redirect("/portal");
  return (
    <>
      <span className="eyebrow">One more step</span>
      <h1 className="mt-4 text-[36px] font-medium tracking-tight">Check your inbox</h1>
      <p className="mt-4 text-[15px] text-ink/75">We sent a confirmation link to <b>{s.user.email}</b>. Open it to activate your account. The link expires in 24 hours.</p>
      <div className="mt-8"><ResendButton /></div>
      <form action={logout} className="mt-6"><button className="text-[13px] underline underline-offset-4">Sign out</button></form>
    </>
  );
}
