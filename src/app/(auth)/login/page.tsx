import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string; verified?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <span className="eyebrow">Client &amp; staff login</span>
      <h1 className="mt-4 text-[36px] font-medium tracking-tight">Sign in</h1>
      {sp.reset && <p className="mt-6 border-l-4 border-ink bg-brand-yellow/30 px-4 py-3 text-[14px]">Password updated. Please sign in with your new password.</p>}
      {sp.verified && <p className="mt-6 border-l-4 border-ink bg-brand-yellow/30 px-4 py-3 text-[14px]">Email confirmed. You can now sign in.</p>}
      {sp.error === "mfa" && <p className="mt-6 border-l-4 border-red-700 bg-red-50 px-4 py-3 text-[14px]">Too many incorrect codes. Please sign in again.</p>}
      <div className="mt-8"><LoginForm next={sp.next} /></div>
      <p className="mt-10 text-[14px] text-ink/70">New client? <Link href="/register" className="font-semibold underline underline-offset-4">Open an account</Link></p>
      <p className="mt-2 text-[14px] text-ink/70"><Link href="/" className="underline underline-offset-4">← Back to website</Link></p>
    </>
  );
}
