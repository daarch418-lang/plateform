import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/site/Logo";
import { getProfile } from "@/lib/settings";

export const metadata = { title: "Page not found" };

export default async function NotFound() {
  const p = await getProfile();
  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-2 bg-ink text-white">
      <div className="flex flex-col justify-between p-8 sm:p-12 lg:p-16">
        <Logo name={p.brandName} dark />
        <div className="py-16">
          <span className="eyebrow-light">Error 404</span>
          <h1 className="mt-6 text-display-lg font-medium max-w-xl">This page has left the terminal.</h1>
          <p className="mt-6 max-w-md text-[16px] leading-relaxed text-white/65">The address may be mistyped, or the page has moved. If you are looking for a shipment, enter its tracking reference on the tracking page.</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/" className="btn-yellow">Back to home</Link>
            <Link href="/track" className="btn-outline text-white">Track a shipment</Link>
            <Link href="/contact" className="btn-outline text-white">Contact us</Link>
          </div>
        </div>
        <p className="text-[13px] text-white/40">{[p.phone, p.email].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="relative hidden lg:block">
        <Image src="/media/img/containers-overhead.jpg" alt="" fill priority sizes="50vw" className="object-cover opacity-80" />
      </div>
    </main>
  );
}
