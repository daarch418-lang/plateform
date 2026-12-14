import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";

let transport: Transporter | null = null;

export async function sendMail(msg: { to: string; subject: string; text: string }) {
  if (!env.smtp.host) {
    // Development only: production refuses to start without SMTP_HOST (env.ts).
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
