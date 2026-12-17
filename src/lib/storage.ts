import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "./env";
import { randomToken, sha256, sign, safeEqual } from "./crypto";

/**
 * Private file storage. Uses an S3-compatible bucket (private ACL, signed URLs)
 * when configured, otherwise a local directory outside /public (development).
 */
const LOCAL_ROOT = path.join(process.cwd(), "storage");
const s3Enabled = () => !!env.s3.bucket;

let s3: S3Client | null = null;
function client() {
  s3 ??= new S3Client({
    region: env.s3.region,
    endpoint: env.s3.endpoint || undefined,
    forcePathStyle: !!env.s3.endpoint,
    credentials: { accessKeyId: env.s3.accessKeyId, secretAccessKey: env.s3.secretAccessKey },
  });
  return s3;
}

// Allow-list of upload types, validated by magic bytes, not just the declared type.
const SIGNATURES: { mime: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { mime: "application/pdf", ext: "pdf", test: (b) => b.subarray(0, 5).toString() === "%PDF-" },
  { mime: "image/png", ext: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/webp", ext: "webp", test: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  { mime: "video/mp4", ext: "mp4", test: (b) => b.subarray(4, 8).toString() === "ftyp" },
  { mime: "video/webm", ext: "webm", test: (b) => b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) },
  { mime: "text/vtt", ext: "vtt", test: (b) => b.subarray(0, 6).toString().replace(/^﻿/, "").startsWith("WEBVTT") },
];

export const DOC_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/webm"];

export async function validateUpload(file: File, allowed: string[], maxBytes: number) {
  if (!file || file.size === 0) return { error: "Please choose a file." } as const;
  if (file.size > maxBytes) return { error: `File is too large (max ${Math.round(maxBytes / 1024 / 1024)} MB).` } as const;
  const buf = Buffer.from(await file.arrayBuffer());
  const sig = SIGNATURES.find((s) => allowed.includes(s.mime) && s.test(buf));
  if (!sig) return { error: "File type not allowed." } as const;
  return { buf, mime: sig.mime, ext: sig.ext, sha: sha256(buf) } as const;
}

export async function putObject(prefix: string, ext: string, buf: Buffer, mime: string) {
  if (env.isProd && !useS3()) throw new Error("Persistent file storage is not configured");
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${randomToken(18)}.${ext}`;
  if (s3Enabled()) {
    await client().send(new PutObjectCommand({ Bucket: env.s3.bucket, Key: key, Body: buf, ContentType: mime, ServerSideEncryption: env.s3.endpoint ? undefined : "AES256" }));
  } else {
    const full = path.join(LOCAL_ROOT, key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, buf, { mode: 0o600 });
  }
  return key;
}

export async function deleteObject(key: string) {
  if (s3Enabled()) await client().send(new DeleteObjectCommand({ Bucket: env.s3.bucket, Key: key }));
  else await unlink(path.join(LOCAL_ROOT, key)).catch(() => undefined);
}

/** Short-lived download link. Callers must authorise access BEFORE calling this. */
export async function signedUrl(key: string, fileName: string, ttlSec = 300, inline = false) {
  const disposition = `${inline ? "inline" : "attachment"}; filename="${fileName.replace(/[^\w.\- ]/g, "_")}"`;
  if (s3Enabled()) {
    return getSignedUrl(client(), new GetObjectCommand({ Bucket: env.s3.bucket, Key: key, ResponseContentDisposition: disposition }), { expiresIn: ttlSec });
  }
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const payload = `${key}|${exp}|${inline ? 1 : 0}|${fileName}`;
  const q = new URLSearchParams({ k: key, e: String(exp), i: inline ? "1" : "0", n: fileName, s: sign(payload) });
  return `/api/files?${q}`;
}

export function verifyLocalSignature(q: URLSearchParams) {
  const key = q.get("k") ?? "", exp = Number(q.get("e")), inline = q.get("i") === "1", name = q.get("n") ?? "file";
  if (!key || !exp || exp < Date.now() / 1000 || key.includes("..")) return null;
  if (!safeEqual(sign(`${key}|${exp}|${inline ? 1 : 0}|${name}`), q.get("s") ?? "")) return null;
  return { key, inline, name };
}

export async function readLocal(key: string) {
  const full = path.join(LOCAL_ROOT, key);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error("bad key");
  return readFile(full);
}

/** Reads a small object's bytes server-side (used for subtitles, which browsers will not load cross-origin). */
export async function readObject(key: string): Promise<Buffer> {
  if (!s3Enabled()) return readLocal(key);
  const res = await client().send(new GetObjectCommand({ Bucket: env.s3.bucket, Key: key }));
  return Buffer.from(await res.Body!.transformToByteArray());
}
