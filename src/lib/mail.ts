import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";
import { renderEmail } from "./emailTemplate";
import { getProfile } from "./settings";

let transport: Transporter | null = null;

export function mailAvailable() {
  return !env.isProd || Boolean(env.smtp.host);
}

export async function sendMail(msg: { to: string; subject: string; text: string }) {
  if (!mailAvailable()) throw new Error("SMTP is not configured");
  if (!env.smtp.host) {
    // Local development without SMTP: print the email and keep the latest one per recipient so the
    // "Check your inbox" page can show the link. Never reached in production (mailAvailable above).
    console.info(`\n[mail:dev] To: ${msg.to}\nSubject: ${msg.subject}\n${msg.text}\n`);
    devOutbox().set(msg.to.toLowerCase(), msg.text);
    return;
  }
  transport ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    requireTLS: env.smtp.port !== 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
  });
  const p = await getProfile().catch(() => null);
  const html = renderEmail(msg.subject, msg.text, { name: p?.brandName ?? "Crownstone Vault & Logistics", phone: p?.phone, email: p?.email, appUrl: env.appUrl });
  await transport.sendMail({ from: env.smtp.from, ...msg, html });
}

/** Sends without throwing: returns false (and logs the reason server-side) if delivery failed. */
export async function trySendMail(msg: { to: string; subject: string; text: string }): Promise<boolean> {
  try {
    await sendMail(msg);
    return true;
  } catch (e) {
    console.error(`[mail] could not send "${msg.subject}":`, e instanceof Error ? e.message : e);
    return false;
  }
}

function devOutbox(): Map<string, string> {
  const g = globalThis as unknown as { __devOutbox?: Map<string, string> };
  return (g.__devOutbox ??= new Map());
}

/** Development only (no SMTP configured): the first link in the latest email sent to this address. */
export function devLatestLink(to: string): string | null {
  if (env.isProd || env.smtp.host) return null;
  return devOutbox().get(to.toLowerCase())?.match(/https?:\/\/\S+/)?.[0] ?? null;
}
