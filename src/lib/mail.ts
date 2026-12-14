import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";

let transport: Transporter | null = null;

export function mailAvailable() {
  return !env.isProd || Boolean(env.smtp.host);
}

export async function sendMail(msg: { to: string; subject: string; text: string }) {
  if (!mailAvailable()) throw new Error("SMTP is not configured");
  if (!env.smtp.host) {
    console.info(`\n[mail:dev] To: ${msg.to}\nSubject: ${msg.subject}\n${msg.text}\n`);
    return;
  }
  transport ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    requireTLS: env.smtp.port !== 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
  });
  await transport.sendMail({ from: env.smtp.from, ...msg });
}
