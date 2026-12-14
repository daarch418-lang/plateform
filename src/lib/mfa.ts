import "server-only";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { decrypt, encrypt, randomToken, sha256 } from "./crypto";

authenticator.options = { window: 1, step: 30 };

export function newMfaSecret() {
  const secret = authenticator.generateSecret(20);
  return { secret, encrypted: encrypt(secret) };
}

export async function mfaQr(email: string, issuer: string, secret: string) {
  return QRCode.toDataURL(authenticator.keyuri(email, issuer, secret), { margin: 1, width: 220 });
}

export function verifyTotp(encryptedSecret: string, code: string) {
  const clean = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return false;
  return authenticator.verify({ token: clean, secret: decrypt(encryptedSecret) });
}

export function verifyTotpPlain(secret: string, code: string) {
  const clean = code.replace(/\s+/g, "");
  return /^\d{6}$/.test(clean) && authenticator.verify({ token: clean, secret });
}

export function newRecoveryCodes(n = 10) {
  const codes = Array.from({ length: n }, () => randomToken(8).replace(/[^A-Za-z0-9]/g, "").slice(0, 10).toUpperCase());
  return { codes, hashes: codes.map((c) => sha256(c)) };
}
