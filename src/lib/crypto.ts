import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env";

// Development-only fallback key derived from a fixed label. Production refuses to start without real keys (see env.ts).
function key(material: string, label: string): Buffer {
  if (material) {
    const buf = Buffer.from(material, "base64");
    if (buf.length !== 32) throw new Error(`${label} must be 32 bytes, base64-encoded`);
    return buf;
  }
  return createHash("sha256").update(`dev-only-${label}`).digest();
}

export const sha256 = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(env.encryptionKey, "APP_ENCRYPTION_KEY"), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(payload: string): string {
  const [iv, tag, data] = payload.split(".").map((p) => Buffer.from(p, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(env.encryptionKey, "APP_ENCRYPTION_KEY"), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function sign(value: string): string {
  return createHmac("sha256", key(env.signingKey, "APP_SIGNING_KEY")).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
