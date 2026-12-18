"use server";

import { staffActor } from "@/lib/auth";
import { guardAction } from "@/lib/security";
import { createDirectUpload, directUploadsEnabled } from "@/lib/storage";
import { UPLOAD_KINDS, isUploadKind } from "@/lib/uploads";

export type UploadTicket =
  | { mode: "form" }
  | { mode: "direct"; url: string; headers: Record<string, string>; ticket: string }
  | { error: string };

/** Issues a short-lived signed URL so the browser can send a file straight to private storage. */
export async function requestUpload(kind: string, size: number, mime: string): Promise<UploadTicket> {
  if (!isUploadKind(kind)) return { error: "Unknown upload." };
  const k = UPLOAD_KINDS[kind];
  const actor = await staffActor(k.permission);
  if (!directUploadsEnabled()) return { mode: "form" };
  if (!Number.isSafeInteger(size) || size <= 0) return { error: "Please choose a file." };
  if (size > k.maxBytes) return { error: `File is too large (max ${Math.round(k.maxBytes / 1024 / 1024)} MB).` };
  if (!(await guardAction(`upload:${actor.id}`, 60, 600))) return { error: "Too many uploads. Please wait a few minutes." };
  const r = await createDirectUpload(kind, actor.id, mime, size, k.types);
  return r.url ? { mode: "direct", url: r.url, headers: r.headers, ticket: r.ticket } : { error: r.error ?? "File type not allowed." };
}
