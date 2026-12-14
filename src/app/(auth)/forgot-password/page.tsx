import Link from "next/link";
import { ForgotForm } from "./Form";
export const metadata = { title: "Reset password" };
export default function Forgot() {
  return (
    <>
      <span className="eyebrow">Account recovery</span>
      <h1 className="mt-4 text-[36px] font-medium tracking-tight">Forgot your password?</h1>
      <p className="mt-3 text-[14px] text-ink/70">Enter your email and we will send you a secure reset link.</p>
      <div className="mt-8"><ForgotForm /></div>
      <p className="mt-8 text-[14px]"><Link href="/login" className="underline underline-offset-4">← Back to sign in</Link></p>
    </>
  );
}
