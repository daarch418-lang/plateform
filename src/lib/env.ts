import "server-only";

const building = process.env.NEXT_PHASE === "phase-production-build";

export const REQUIRED_IN_PRODUCTION = ["APP_URL", "DATABASE_URL", "APP_ENCRYPTION_KEY", "APP_SIGNING_KEY", "SMTP_HOST"];

function read(name: string, { requiredInProd = false } = {}): string {
  const v = process.env[name]?.trim() ?? "";
  if (!v && requiredInProd && process.env.NODE_ENV === "production" && !building) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

export const env = {
  isProd: process.env.NODE_ENV === "production",
  appUrl: (read("APP_URL", { requiredInProd: true }) || "http://localhost:3000").replace(/\/$/, ""),
  encryptionKey: read("APP_ENCRYPTION_KEY", { requiredInProd: true }),
  signingKey: read("APP_SIGNING_KEY", { requiredInProd: true }),
  trustedProxyHops: Number(read("TRUSTED_PROXY_HOPS") || "0"),
  smtp: {
    host: read("SMTP_HOST", { requiredInProd: true }),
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
