import { PageHero } from "@/components/ui/PageHero";
import { currentUser } from "@/lib/auth";
import { serviceBySlug } from "@/lib/content";
import { QuoteForm } from "./QuoteForm";
import { getSiteImages, isUploaded } from "@/lib/siteImages";

export const metadata = { title: "Get a Quote" };

export default async function Quote({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const img = await getSiteImages();
  const sp = await searchParams;
  const user = await currentUser();
  const svc = sp.service ? serviceBySlug(sp.service) : undefined;
  return (
    <>
      <PageHero eyebrow="Get a quote" title="Request a written quotation." intro="Tell us what you are shipping and where. We reply with an itemised quotation showing what is included." image={img["quote.hero"]} />
      <section className="container-site py-20 lg:py-24 grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <QuoteForm defaults={{ name: user?.name, email: user?.email, phone: user?.phone ?? undefined, company: user?.customer?.companyName ?? undefined, method: svc?.method, service: svc?.slug }} />
        </div>
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-ink text-white p-8">
            <h2 className="eyebrow-light">What happens next</h2>
            <ol className="mt-6 space-y-4 text-[14px] text-white/75">
              <li><b className="text-white">1.</b> We review routing, carriers and any customs requirements.</li>
              <li><b className="text-white">2.</b> You receive a written quotation with its validity date.</li>
              <li><b className="text-white">3.</b> Accept it in your account to book — your quote becomes a booking with a reference.</li>
            </ol>
          </div>
          <p className="text-[12px] text-mute leading-relaxed">All prices are quoted in US dollars. A quotation is not a contract of carriage; terms are confirmed at booking.</p>
        </aside>
      </section>
    </>
  );
}
