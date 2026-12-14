import { videosFor } from "@/lib/videos";
import { PageHero } from "@/components/ui/PageHero";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { humanize } from "@/lib/format";

export const metadata = { title: "Media" };

const ORDER = ["HOME_INTRO", "OPERATIONS", "PORT", "WAREHOUSE", "MISSION", "CUSTOMER_INFO"] as const;
const TITLES: Record<string, string> = { HOME_INTRO: "Company introduction", OPERATIONS: "Shipping operations", PORT: "Port & container operations", WAREHOUSE: "Warehouse & vault", MISSION: "Our mission", CUSTOMER_INFO: "Customer information" };

export default async function Videos() {
  const all = await videosFor([...ORDER]);
  return (
    <>
      <PageHero eyebrow="Media" title="Our operations on film" intro="Port, warehouse and transport footage, plus guides for clients using the portal." />
      <div className="container-site py-16 lg:py-24 space-y-20">
        {ORDER.map((cat) => {
          const vids = all.filter((v) => v.placement === cat);
          if (!vids.length) return null;
          return (
            <section key={cat} aria-labelledby={cat}>
              <h2 id={cat} className="eyebrow mb-8">{TITLES[cat] ?? humanize(cat)}</h2>
              <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
                {vids.map((v) => <div key={v.id}><VideoPlayer video={v} /><h3 className="mt-4 text-[17px] font-semibold">{v.title}</h3></div>)}
              </div>
            </section>
          );
        })}
        {!all.length && <p className="text-mute">No videos have been published yet.</p>}
      </div>
    </>
  );
}
