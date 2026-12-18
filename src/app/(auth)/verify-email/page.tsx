import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { logout } from "../actions";
import { ResendButton } from "./Resend";
import { devLatestLink } from "@/lib/mail";

export const metadata = { title: "Verify your email" };

export default async function VerifyEmail({ searchParams }: { searchParams: Promise<{ unsent?: string }> }) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.user.emailVerifiedAt) redirect("/portal");
  const devLink = devLatestLink(s.user.email);
  const unsent = (await searchParams).unsent === "1";
  return (
    <>
      <span className="eyebrow">One more step</span>
      <h1 className="mt-4 text-[36px] font-medium tracking-tight">Check your inbox</h1>
      {unsent
        ? <p className="mt-4 border-l-4 border-red-700 bg-red-50 px-4 py-3 text-[14px]">Your account was created, but we couldn&apos;t send the confirmation email to <b>{s.user.email}</b> just now. Press <b>Resend email</b> below in a few minutes.</p>
        : <p className="mt-4 text-[15px] text-ink/75">We sent a confirmation link to <b>{s.user.email}</b>. Open it to activate your account. The link expires in 24 hours. If you can&apos;t find it, check your Spam folder.</p>}
      {devLink && (
        <div className="mt-6 border-l-4 border-brand-yellow bg-paper-grey px-4 py-3 text-[13px]">
          <p className="font-semibold">Local testing — email sending is not connected on this computer</p>
          <p className="mt-1 text-ink/70">The email was not delivered. Use the confirmation link here instead (shown only on a development machine, never on the live site):</p>
          <a href={devLink} className="mt-2 inline-block font-semibold underline underline-offset-4">Confirm my email address →</a>
        </div>
      )}
      <div className="mt-8"><ResendButton /></div>
      <form action={logout} className="mt-6"><button className="text-[13px] underline underline-offset-4">Sign out</button></form>
    </>
  );
}
