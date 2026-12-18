/**
 * Runs once when the server starts. Warns (does not stop the server) when production is missing
 * settings that weaken security, so the problem is visible in the hosting provider's logs.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const warn = (m: string) => console.warn(`[config] ${m}`);
  const hops = Number(process.env.TRUSTED_PROXY_HOPS);
  if (!process.env.CLIENT_IP_HEADER?.trim() && process.env.VERCEL !== "1" && !(Number.isSafeInteger(hops) && hops > 0)) {
    warn("Client IP is unknown: set CLIENT_IP_HEADER (automatic on Vercel) or TRUSTED_PROXY_HOPS. Until then every visitor shares one sign-in rate limit and suspicious-IP detection is off.");
  }
  for (const k of ["APP_ENCRYPTION_KEY", "APP_SIGNING_KEY"]) if (!process.env[k]?.trim()) warn(`${k} is not set: sign-in with two-step verification and file downloads will fail.`);
  if (!process.env.SMTP_HOST?.trim()) warn("SMTP_HOST is not set: registration, password reset and security alert emails are disabled.");
  if (!process.env.S3_BUCKET?.trim()) warn("S3_BUCKET is not set: document and media uploads are disabled.");
  if (!process.env.STRIPE_SECRET_KEY?.trim()) warn("STRIPE_SECRET_KEY is not set: online card payments are disabled.");
}
