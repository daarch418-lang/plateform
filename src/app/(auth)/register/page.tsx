import Link from "next/link";
import { RegisterForm } from "./RegisterForm";

export const metadata = { title: "Open an account" };

export default function Register() {
  return (
    <>
      <span className="eyebrow">Client account</span>
      <h1 className="mt-4 text-[36px] font-medium tracking-tight">Open an account</h1>
      <p className="mt-3 text-[14px] text-ink/70">Book shipments, track deliveries, manage storage and download documents.</p>
      <div className="mt-8"><RegisterForm /></div>
      <p className="mt-8 text-[14px] text-ink/70">Already have an account? <Link href="/login" className="font-semibold underline underline-offset-4">Sign in</Link></p>
    </>
  );
}
