import "server-only";
import type { VideoPlacement } from "@prisma/client";
import { db } from "./db";
import { signedUrl } from "./storage";

/** Public videos have a static/public src; private ones are stored in object storage and signed on demand. */
export async function resolveVideo<T extends { src: string; isPublic: boolean; title: string }>(v: T): Promise<T> {
  if (v.src.startsWith("/") || v.src.startsWith("https://")) return v;
  return { ...v, src: await signedUrl(v.src, `${v.title}.mp4`, 3600, true) };
}

export async function videosFor(placements: VideoPlacement[], opts: { includePrivate?: boolean } = {}) {
  const rows = await db.video.findMany({
    where: { placement: { in: placements }, published: true, ...(opts.includePrivate ? {} : { isPublic: true }) },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  }).catch(() => []);
  return Promise.all(rows.map((r) => resolveVideo(r)));
}
