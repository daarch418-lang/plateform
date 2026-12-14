import Image from "next/image";
import { Logo } from "@/components/site/Logo";
import { getProfile } from "@/lib/settings";
import { getSiteImages, isUploaded } from "@/lib/siteImages";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const img = await getSiteImages();
  const p = await getProfile();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden lg:block bg-ink">
        <Image src={img["auth.side"]} unoptimized={isUploaded(img["auth.side"])} alt="" fill priority sizes="50vw" className="object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/20" />
        <div className="absolute left-12 top-10"><Logo name={p.brandName} dark /></div>
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="text-display-md font-medium max-w-md">Your shipments, storage and documents — in one secure place.</p>
        </div>
      </div>
      <main id="main" className="flex flex-col px-6 py-10 sm:px-12 lg:px-20">
        <div className="lg:hidden mb-10"><Logo name={p.brandName} /></div>
        <div className="my-auto w-full max-w-md mx-auto">{children}</div>
      </main>
    </div>
  );
}
