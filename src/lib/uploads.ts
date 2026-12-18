import "server-only";
import type { Permission } from "./rbac";
import { DOC_TYPES, IMAGE_TYPES, VIDEO_TYPES, claimDirectUpload, putObject, validateUpload } from "./storage";

const MB = 1024 * 1024;

/** Every kind of file the site accepts: where it is stored, which types, the size limit and who may upload it. */
export const UPLOAD_KINDS = {
  video: { prefix: "videos", types: VIDEO_TYPES, maxBytes: 200 * MB, permission: "content.manage" },
  poster: { prefix: "posters", types: IMAGE_TYPES, maxBytes: 8 * MB, permission: "content.manage" },
  subtitles: { prefix: "subtitles", types: ["text/vtt"], maxBytes: 1 * MB, permission: "content.manage" },
  siteImage: { prefix: "site-images", types: IMAGE_TYPES, maxBytes: 15 * MB, permission: "content.manage" },
  document: { prefix: "documents", types: DOC_TYPES, maxBytes: 20 * MB, permission: "documents.manage" },
} satisfies Record<string, { prefix: string; types: string[]; maxBytes: number; permission: Permission }>;

export type UploadKind = keyof typeof UPLOAD_KINDS;
export const isUploadKind = (k: string): k is UploadKind => Object.hasOwn(UPLOAD_KINDS, k);

export type StoredFile = { key: string; mime: string; ext: string; sha: string; size: number; name: string };

/**
 * Takes the file for form field `field`: either uploaded straight to the bucket (hidden `<field>__upload`
 * ticket, see DirectFileInput) or sent with the form itself (local development, or JavaScript disabled).
 * Returns null when no file was chosen.
 */
export async function receiveFile(fd: FormData, field: string, kind: UploadKind, userId: string): Promise<StoredFile | { error: string } | null> {
  const k = UPLOAD_KINDS[kind];
  const ticket = fd.get(`${field}__upload`);
  const name = String(fd.get(`${field}__name`) ?? "").slice(0, 200);
  if (typeof ticket === "string" && ticket) {
    const r = await claimDirectUpload(ticket, kind, userId, k.prefix, k.types, k.maxBytes);
    return "key" in r ? { ...r, name: name || `upload.${r.ext}` } : { error: r.error };
  }
  const file = fd.get(field);
  if (!(file instanceof File) || file.size === 0) return null;
  const v = await validateUpload(file, k.types, k.maxBytes);
  if (!v.buf) return { error: v.error ?? "File type not allowed." };
  const key = await putObject(k.prefix, v.ext, v.buf, v.mime);
  return { key, mime: v.mime, ext: v.ext, sha: v.sha, size: v.buf.length, name: file.name.slice(0, 200) };
}
