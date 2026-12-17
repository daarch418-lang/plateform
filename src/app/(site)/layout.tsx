import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { getProfile } from "@/lib/settings";
import { currentUser } from "@/lib/auth";
import { isStaff } from "@/lib/rbac";
import { SERVICES } from "@/lib/content";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [p, user] = await Promise.all([getProfile(), currentUser()]);
  return (
    <>
      <SiteHeader brand={p.brandName} hours={p.hours} phone={p.phone} email={p.email} services={SERVICES.map(({ slug, title }) => ({ slug, title }))} signedIn={!!user} portalHref={isStaff(user?.role) ? "/admin" : "/portal"} />
      <main id="main">{children}</main>
      <SiteFooter p={p} />
    </>
  );
}
