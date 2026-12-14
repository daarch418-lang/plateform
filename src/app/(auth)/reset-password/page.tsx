import Link from "next/link";
import { ResetForm } from "./Form";
export const metadata = { title: "Set a new password" };
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  return (
    <>
      <span className="eyebrow">Account recovery</span>
      <h1 className="mt-4 text-[36px] font-medium tracking-tight">Set a new password</h1>
      {token ? <div className="mt-8"><ResetForm token={token} /></div> : <p className="mt-6">This link is incomplete. <Link href="/forgot-password" className="underline">Request a new one</Link>.</p>}
    </>
  );
}
