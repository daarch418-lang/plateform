import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/rbac";
import { getProfile } from "@/lib/settings";
import { Logo } from "@/components/site/Logo";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  const p = await getProfile();
  return (
    <div className="min-h-screen bg-paper-grey">
      <header className="bg-white border-b border-ink/10"><div className="container-site flex h-16 items-center justify-between">
        <Logo name={p.brandName} />
        <Link href={isStaff(user.role) ? "/admin" : "/portal"} className="text-[13px] font-semibold underline underline-offset-4">← Back to {isStaff(user.role) ? "dashboard" : "portal"}</Link>
      </div></header>
      <main id="main" className="container-site py-10 max-w-4xl">{children}</main>
    </div>
  );
}
