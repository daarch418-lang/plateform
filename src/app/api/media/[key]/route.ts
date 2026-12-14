import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { readObject, signedUrl } from "@/lib/storage";

/** Site images (always public) and video thumbnails/subtitles (public if the video is public; otherwise sign-in required). */
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key);
  const path = `/api/media/${encodeURIComponent(key)}`;
  const asset = await db.mediaAsset.findFirst({ where: { src: key }, select: { id: true } });
  const video = asset ? null : await db.video.findFirst({ where: { OR: [{ poster: path }, { subtitlesSrc: path }] } });
  if (!asset && !video) return new NextResponse("Not found", { status: 404 });
  if (video && !(video.isPublic && video.published)) {
    const s = await getSession();
    if (!s || s.mfaPending) return new NextResponse("Unauthorized", { status: 401 });
  }
  if (video && video.subtitlesSrc === path) {
    // Served same-origin: <track> elements refuse cross-origin subtitle files without CORS.
    const buf = await readObject(key).catch(() => null);
    if (!buf || buf.length > 1024 * 1024) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": video.isPublic ? "public, max-age=300" : "private, no-store", "X-Content-Type-Options": "nosniff" } });
  }
  const url = await signedUrl(key, key.split("/").pop() ?? "file", 600, true);
  return NextResponse.redirect(new URL(url, process.env.APP_URL || "http://localhost:3000"), 302);
}
