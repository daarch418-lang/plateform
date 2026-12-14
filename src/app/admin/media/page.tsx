import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveVideo } from "@/lib/videos";
import { PageTitle, Panel, Empty } from "@/components/dash/ui";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { updateVideo, resetSiteImage } from "../_actions/content";
import { VideoUpload, PLACEMENT_LABEL, SiteImageSlot } from "./Form";
import { IMAGE_SLOTS, getSiteImages, isUploaded } from "@/lib/siteImages";

export default async function Media() {
  await requireStaff("content.manage");
  const images = await getSiteImages();
  const videos = await Promise.all((await db.video.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }] })).map((v) => resolveVideo(v)));
  return (
    <>
      <PageTitle title="Videos & media" sub="Corporate videos and the photographs used across the website" />
      <Panel title="Upload a video"><VideoUpload /></Panel>
      <div className="mt-6">
        {videos.length ? (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {videos.map((v) => (
              <div key={v.id} className="bg-white border border-ink/10">
                <VideoPlayer video={v} showMeta={false} />
                <div className="p-4 space-y-3">
                  <p className="font-semibold">{v.title} {!v.published && <span className="badge bg-paper-grey ml-1">Hidden</span>} {!v.isPublic && <span className="badge bg-ink text-white ml-1">Private</span>}</p>
                  <p className="text-[12px] text-mute">{PLACEMENT_LABEL[v.placement]}{v.credit ? ` · ${v.credit}` : ""}</p>
                  <form action={updateVideo.bind(null, "order")} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={v.id} />
                    <select name="placement" defaultValue={v.placement} className="input h-8 w-auto text-[12px]">{Object.entries(PLACEMENT_LABEL).map(([k, l]) => <option key={k} value={k}>{l.split(" (")[0]}</option>)}</select>
                    <input name="sortOrder" type="number" defaultValue={v.sortOrder} className="input h-8 w-16 text-[12px]" aria-label="Sort order" />
                    <button className="btn-outline-dark btn-sm h-8">Save</button>
                    <button formAction={updateVideo.bind(null, "toggle")} className="btn-outline-dark btn-sm h-8">{v.published ? "Hide" : "Publish"}</button>
                    <button formAction={updateVideo.bind(null, "delete")} className="btn-outline-dark btn-sm h-8">Delete</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        ) : <Empty title="No videos yet" />}
      </div>
      <section className="mt-12">
        <h2 className="text-[20px] font-semibold">Site images</h2>
        <p className="mt-1 mb-5 max-w-3xl text-[13px] text-mute">Replace any photograph on the public website with the company&apos;s own image (JPG, PNG or WebP, up to 15 MB; landscape, at least 1920 px wide works best). Use only images the company owns or is licensed to use, and never present stock photos as the company&apos;s own facilities.</p>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {Object.entries(IMAGE_SLOTS).map(([slot, def]) => (
            <SiteImageSlot key={slot} slot={slot} label={def.label} src={images[slot]} custom={isUploaded(images[slot])} onReset={resetSiteImage} />
          ))}
        </div>
      </section>
    </>
  );
}
