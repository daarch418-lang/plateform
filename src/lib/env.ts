import "server-only";

function read(name: string): string {
  return process.env[name]?.trim() ?? "";
}

const isProd = process.env.NODE_ENV === "production";

function appUrl(): string {
  const vercel = read("VERCEL_PROJECT_PRODUCTION_URL");
  const base = read("APP_URL") || (vercel ? `https://${vercel}` : "") || (isProd ? "" : "http://localhost:3000");
  const url = URL.canParse(base) ? new URL(base) : null;
  if (!url || (isProd && url.protocol !== "https:") || url.username || url.password) {
    throw new Error("Set APP_URL to the site's public HTTPS address");
  }
  return url.origin;
}

export const env = {
  isProd,
  get appUrl() { return appUrl(); },
  encryptionKey: read("APP_ENCRYPTION_KEY"),
  signingKey: read("APP_SIGNING_KEY"),
  trustedProxyHops: Number(read("TRUSTED_PROXY_HOPS") || "0"),
  /**
   * Header set (and overwritten) by the hosting platform with the real client IP. On Vercel this defaults to
   * x-vercel-forwarded-for, which Vercel fills from the connection itself and clients cannot spoof.
   */
  clientIpHeader: read("CLIENT_IP_HEADER").toLowerCase() || (read("VERCEL") === "1" ? "x-vercel-forwarded-for" : ""),
  smtp: {
    host: read("SMTP_HOST"),
    port: Number(read("SMTP_PORT") || "587"),
    user: read("SMTP_USER"),
    password: read("SMTP_PASSWORD"),
    from: read("MAIL_FROM") || "no-reply@localhost",
  },
  securityAlertEmail: read("SECURITY_ALERT_EMAIL"),
  s3: {
    endpoint: read("S3_ENDPOINT"),
    region: read("S3_REGION") || "us-east-1",
    bucket: read("S3_BUCKET"),
    accessKeyId: read("S3_ACCESS_KEY_ID"),
    secretAccessKey: read("S3_SECRET_ACCESS_KEY"),
  },
  stripe: {
    secretKey: read("STRIPE_SECRET_KEY"),
    webhookSecret: read("STRIPE_WEBHOOK_SECRET"),
  },
};
