"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { staffActor } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { aboutSchema, profileSchema } from "@/lib/settings";
import { IMAGE_TYPES, VIDEO_TYPES, putObject, validateUpload, deleteObject } from "@/lib/storage";
import { securityEvent } from "@/lib/security";
import type { FormState } from "@/components/ui/Form";
import { opt, s } from "./util";
import { IMAGE_SLOTS } from "@/lib/siteImages";

async function saveSetting(key: string, value: unknown, actorId: string) {
  await db.companySetting.upsert({ where: { key }, create: { key, value: value as Prisma.InputJsonValue, updatedById: actorId }, update: { value: value as Prisma.InputJsonValue, updatedById: actorId } });
}

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("settings.manage");
  const raw: Record<string, string> = {};
  for (const k of Object.keys(profileSchema.shape)) raw[k] = s(fd, k);
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return { message: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  for (const k of ["linkedin", "instagram", "x"] as const) if (parsed.data[k] && !/^https:\/\//.test(parsed.data[k])) return { message: `${k} must be an https:// link.` };
  await saveSetting("profile", parsed.data, actor.id);
  await audit(actor, "settings.profile", "CompanySetting", "profile");
  revalidatePath("/", "layout");
  return { ok: true, message: "Company profile saved." };
}

const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);

export async function saveAbout(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("content.manage");
  const parsed = aboutSchema.safeParse({
    background: s(fd, "background"), mission: s(fd, "mission"), vision: s(fd, "vision"), philosophy: s(fd, "philosophy"), securityCommitments: s(fd, "securityCommitments"),
    capabilities: lines(s(fd, "capabilities")),
    coverage: lines(s(fd, "coverage")).map((l) => { const [region, ...rest] = l.split("|"); return { region: region.trim(), lanes: rest.join("|").trim() }; }),
    figures: lines(s(fd, "figures")).slice(0, 2).map((l) => { const [value, ...rest] = l.split("|"); return { value: value.trim(), label: rest.join("|").trim() }; }).filter((f) => f.value && f.label),
    history: lines(s(fd, "history")).map((l) => { const [year, ...rest] = l.split("|"); return { year: year.trim(), text: rest.join("|").trim() }; }),
    team: lines(s(fd, "team")).map((l) => { const [name, title, bio, photo] = l.split("|").map((x) => x?.trim() ?? ""); return { name, title, bio, photo }; }),
  });
  if (!parsed.success) return { message: "Some content is too long or malformed: " + parsed.error.issues[0]?.path.join(".") };
  await saveSetting("about", parsed.data, actor.id);
  await audit(actor, "settings.about", "CompanySetting", "about");
  revalidatePath("/", "layout");
  return { ok: true, message: "Website content saved." };
}

const PLACEMENTS = ["HOME_INTRO", "OPERATIONS", "PORT", "WAREHOUSE", "MISSION", "CUSTOMER_INFO", "PORTAL"];

export async function uploadVideo(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("content.manage");
  const title = s(fd, "title"), placement = s(fd, "placement");
  if (!title || !PLACEMENTS.includes(placement)) return { message: "Title and category are required." };
  const video = fd.get("video") as File;
  const v = await validateUpload(video, VIDEO_TYPES, 200 * 1024 * 1024);
  if ("error" in v) { await securityEvent("UPLOAD_REJECTED", "LOW", { userId: actor.id, metadata: { kind: "video", reason: v.error } }); return { message: v.error }; }
  const isPublic = placement !== "PORTAL" && fd.get("isPublic") !== "off";
  const key = await putObject("videos", v.ext, v.buf, v.mime);
  let poster: string | undefined, subtitles: string | undefined;
  const posterFile = fd.get("poster") as File | null;
  if (posterFile && posterFile.size) {
    const p = await validateUpload(posterFile, IMAGE_TYPES, 8 * 1024 * 1024);
    if ("error" in p) return { message: `Thumbnail: ${p.error}` };
    poster = await putObject("posters", p.ext, p.buf, p.mime);
  }
  const subFile = fd.get("subtitles") as File | null;
  if (subFile && subFile.size) {
    const sub = await validateUpload(subFile, ["text/vtt"], 1024 * 1024);
    if ("error" in sub) return { message: `Subtitles: ${sub.error}` };
    subtitles = await putObject("subtitles", sub.ext, sub.buf, sub.mime);
  }
  const row = await db.video.create({ data: { title: title.slice(0, 160), description: s(fd, "description").slice(0, 1000), placement: placement as never, src: key, poster: poster ? `/api/media/${encodeURIComponent(poster)}` : null, subtitlesSrc: subtitles ? `/api/media/${encodeURIComponent(subtitles)}` : null, credit: opt(fd, "credit"), isPublic, sortOrder: Number(s(fd, "sortOrder") || "0") } });
  await audit(actor, "video.upload", "Video", row.id, { sha256: v.sha, size: v.buf.length });
  revalidatePath("/admin/media");
  return { ok: true, message: "Video uploaded." };
}

export async function updateVideo(op: "order" | "toggle" | "delete", fd: FormData) {
  const actor = await staffActor("content.manage");
  if (!["order", "toggle", "delete"].includes(op)) return;
  const id = s(fd, "id");
  const v = await db.video.findUnique({ where: { id } });
  if (!v) return;
  if (op === "toggle") await db.video.update({ where: { id }, data: { published: !v.published } });
  else if (op === "delete") {
    await db.video.delete({ where: { id } });
    if (!v.src.startsWith("/")) await deleteObject(v.src);
  } else if (op === "order") await db.video.update({ where: { id }, data: { sortOrder: Number(s(fd, "sortOrder") || "0"), placement: (s(fd, "placement") || v.placement) as never } });
  await audit(actor, `video.${op}`, "Video", id);
  revalidatePath("/admin/media");
  revalidatePath("/", "layout");
}

export async function saveAnnouncement(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("content.manage");
  const title = s(fd, "title"), body = s(fd, "body"), audience = s(fd, "audience");
  if (!title || !body || !["PUBLIC", "CUSTOMERS", "STAFF"].includes(audience)) return { message: "Title, message and audience are required." };
  const publish = fd.get("publish") === "on";
  const a = await db.announcement.create({ data: { title: title.slice(0, 160), body: body.slice(0, 3000), audience: audience as never, published: publish, publishedAt: publish ? new Date() : null } });
  await audit(actor, "announcement.create", "Announcement", a.id, { publish });
  revalidatePath("/admin/announcements");
  return { ok: true, message: publish ? "Announcement published." : "Announcement saved as draft." };
}

export async function toggleAnnouncement(op: "toggle" | "delete", fd: FormData) {
  const actor = await staffActor("content.manage");
  const a = await db.announcement.findUnique({ where: { id: s(fd, "id") } });
  if (!a) return;
  if (op === "delete") await db.announcement.delete({ where: { id: a.id } });
  else await db.announcement.update({ where: { id: a.id }, data: { published: !a.published, publishedAt: a.published ? a.publishedAt : new Date() } });
  await audit(actor, "announcement.update", "Announcement", a.id);
  revalidatePath("/admin/announcements");
}

export async function saveTestimonial(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("content.manage");
  const quote = s(fd, "quote"), author = s(fd, "author");
  if (!quote || !author) return { message: "Quote and author are required." };
  if (fd.get("consent") !== "on") return { message: "Testimonials can only be added with the client's written consent on file." };
  const t = await db.testimonial.create({ data: { quote: quote.slice(0, 600), author: author.slice(0, 100), company: opt(fd, "company"), consentOnFile: true, published: fd.get("publish") === "on" } });
  await audit(actor, "testimonial.create", "Testimonial", t.id);
  revalidatePath("/admin/content");
  return { ok: true, message: "Testimonial saved." };
}

export async function toggleTestimonial(op: "toggle" | "delete", fd: FormData) {
  const actor = await staffActor("content.manage");
  const t = await db.testimonial.findUnique({ where: { id: s(fd, "id") } });
  if (!t) return;
  if (op === "delete") await db.testimonial.delete({ where: { id: t.id } });
  else await db.testimonial.update({ where: { id: t.id }, data: { published: !t.published } });
  await audit(actor, "testimonial.update", "Testimonial", t.id);
  revalidatePath("/admin/content");
}

async function siteImageOverrides(): Promise<Record<string, string>> {
  const row = await db.companySetting.findUnique({ where: { key: "siteImages" } });
  return row?.value && typeof row.value === "object" && !Array.isArray(row.value) ? { ...(row.value as Record<string, string>) } : {};
}

/** Replaces one photograph on the public site with an uploaded image (JPG/PNG/WebP, checked by content). */
export async function uploadSiteImage(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("content.manage");
  const slot = s(fd, "slot");
  if (!IMAGE_SLOTS[slot]) return { message: "Choose where the image should appear." };
  const file = fd.get("image") as File | null;
  if (!file || !file.size) return { message: "Choose an image file." };
  const v = await validateUpload(file, IMAGE_TYPES, 15 * 1024 * 1024);
  if ("error" in v) { await securityEvent("UPLOAD_REJECTED", "LOW", { userId: actor.id, metadata: { kind: "site-image", reason: v.error } }); return { message: v.error }; }
  const key = await putObject("site-images", v.ext, v.buf, v.mime);
  await db.mediaAsset.create({ data: { title: IMAGE_SLOTS[slot].label.slice(0, 160), src: key, credit: opt(fd, "credit"), mimeType: v.mime, sizeBytes: v.buf.length } });
  const overrides = await siteImageOverrides();
  const previous = overrides[slot];
  overrides[slot] = `/api/media/${encodeURIComponent(key)}`;
  await saveSetting("siteImages", overrides, actor.id);
  if (previous) await removeAsset(previous);
  await audit(actor, "site_image.replace", "CompanySetting", "siteImages", { slot, sha256: v.sha, size: v.buf.length });
  revalidatePath("/", "layout");
  return { ok: true, message: "Image updated on the website." };
}

export async function resetSiteImage(fd: FormData) {
  const actor = await staffActor("content.manage");
  const slot = s(fd, "slot");
  if (!IMAGE_SLOTS[slot]) return;
  const overrides = await siteImageOverrides();
  const previous = overrides[slot];
  if (!previous) return;
  delete overrides[slot];
  await saveSetting("siteImages", overrides, actor.id);
  await removeAsset(previous);
  await audit(actor, "site_image.reset", "CompanySetting", "siteImages", { slot });
  revalidatePath("/", "layout");
}

async function removeAsset(path: string) {
  const key = decodeURIComponent(path.replace(/^\/api\/media\//, ""));
  await db.mediaAsset.deleteMany({ where: { src: key } });
  await deleteObject(key).catch(() => undefined);
}
