import Link from "next/link";
import { db } from "@/lib/db";
import { trackingRefSchema } from "@/lib/validation";
import { guardAction } from "@/lib/security";
import { PageHero } from "@/components/ui/PageHero";
import { ShipmentProgress, EventTimeline } from "@/components/ui/Tracking";
import { RouteSimulation } from "@/components/ui/RouteSimulation";

export const metadata = { title: "Track Shipment" };

export default async function Track({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const raw = (await searchParams).ref;
  let result: "none" | "invalid" | "limited" | "notfound" | "found" = "none";
  let shipment: Awaited<ReturnType<typeof find>> = null;

  async function find(r: string) {
    // Public lookup reveals route, status and milestones only — never cargo, customer or documents.
    return db.shipment.findUnique({
      where: { trackingRef: r },
      select: {
        trackingRef: true, method: true, status: true, originCity: true, originCountry: true, destinationCity: true, destinationCountry: true,
        bookingDate: true, estimatedDelivery: true, deliveredAt: true,
        events: { orderBy: { occurredAt: "desc" }, select: { id: true, status: true, location: true, description: true, occurredAt: true } },
      },
    });
  }

  if (raw) {
    const parsed = trackingRefSchema.safeParse(raw);
    if (!parsed.success) result = "invalid";
    else if (!(await guardAction("track", 30, 600))) result = "limited";
    else {
      shipment = await find(parsed.data);
      result = shipment ? "found" : "notfound";
    }
  }

  return (
    <>
      <PageHero eyebrow="Shipment tracking" title="Track your shipment." intro="Enter the tracking reference from your booking confirmation. Milestones appear as our operations team records them." />
      <section className="container-site py-14 lg:py-20">
        <form className="flex max-w-2xl border border-ink" role="search">
          <label htmlFor="ref" className="sr-only">Tracking reference</label>
          <input id="ref" name="ref" defaultValue={raw} placeholder="e.g. CS7K2M9QX4PL" className="min-w-0 flex-1 px-5 h-14 text-[16px] uppercase tracking-wider focus:outline-none" autoComplete="off" />
          <button className="btn-dark h-14">Track</button>
        </form>

        <div className="mt-12" aria-live="polite">
          {result === "invalid" && <p className="text-red-700">That does not look like a valid tracking reference.</p>}
          {result === "limited" && <p className="text-red-700">Too many lookups from your connection. Please wait a few minutes and try again.</p>}
          {result === "notfound" && (
            <div className="bg-paper-grey p-8 max-w-2xl">
              <p className="text-[18px] font-semibold">No shipment found for “{raw}”.</p>
              <p className="mt-2 text-[14px] text-ink/70">Check the reference on your booking confirmation. If the shipment was booked recently it may not be active yet. <Link href="/contact" className="underline">Contact us</Link> if you need help.</p>
            </div>
          )}
          {result === "found" && shipment && (
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7"><ShipmentProgress s={shipment} /></div>
              <div className="lg:col-span-5">
                <h2 className="eyebrow mb-6">Milestones</h2>
                <EventTimeline events={shipment.events} />
                <p className="mt-8 text-[12px] text-mute">Shipment owners can <Link href="/login" className="underline">sign in</Link> to see cargo details and documents.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {result !== "found" && (
        <section className="container-site pb-20 lg:pb-28">
          <h2 className="eyebrow mb-6">What tracking looks like</h2>
          <RouteSimulation />
        </section>
      )}
    </>
  );
}
