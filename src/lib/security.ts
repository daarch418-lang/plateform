import "server-only";
import type { Severity } from "@prisma/client";
import { db } from "./db";
import { appendChained } from "./ledger";
import { requestMeta } from "./request";
import { trySendMail } from "./mail";
import { env } from "./env";
import { STAFF_ROLES } from "./rbac";

export type SecurityEventType =
  | "LOGIN_FAILED"
  | "LOGIN_SUCCEEDED"
  | "ACCOUNT_LOCKED"
  | "MFA_FAILED"
  | "MFA_ENABLED"
  | "MFA_DISABLED"
  | "PASSWORD_RESET_REQUESTED"
  | "PASSWORD_CHANGED"
  | "RATE_LIMITED"
  | "SUSPICIOUS_IP_ACTIVITY"
  | "SESSION_REVOKED"
  | "FORBIDDEN_ACCESS"
  | "UPLOAD_REJECTED"
  | "WEBHOOK_SIGNATURE_INVALID"
  | "ROLE_CHANGED";

const ALERT_AT: Severity[] = ["HIGH", "CRITICAL"];

export async function securityEvent(
  type: SecurityEventType,
  severity: Severity,
  data: { userId?: string | null; email?: string | null; metadata?: Record<string, unknown> } = {},
) {
  const meta = await requestMeta();
  await appendChained("securityEvent", 7302, {
    type,
    severity,
    userId: data.userId ?? null,
    email: data.email?.toLowerCase() ?? null,
    ip: meta.ip,
    userAgent: meta.userAgent,
    path: meta.path,
    metadata: data.metadata ?? null,
  });

  if (ALERT_AT.includes(severity)) {
    await alertAdministrators(type, severity, { ...data, ip: meta.ip }).catch((e) =>
      console.error("[security] alert delivery failed", e),
    );
  }
}

async function alertAdministrators(type: string, severity: Severity, info: Record<string, unknown>) {
  const admins = await db.user.findMany({
    where: { role: { in: ["SUPER_ADMIN"] }, disabledAt: null },
    select: { id: true },
  });
  const body = `${type} (${severity}) — account: ${info.email ?? info.userId ?? "n/a"}, source IP: ${info.ip ?? "unknown"}`;
  await db.notification.createMany({
    data: admins.map((a) => ({ userId: a.id, title: "Security alert", body, link: "/admin/security" })),
  });
  if (env.securityAlertEmail) {
    await trySendMail({
      to: env.securityAlertEmail,
      subject: `[Security] ${type} — ${severity}`,
      text: `${body}\n\nReview: ${env.appUrl}/admin/security\n\nThis alert was generated automatically. Evidence is preserved in the append-only security log.`,
    });
  }
}

/**
 * Fixed-window rate limiter stored in PostgreSQL so it works across multiple
 * server instances. Returns false when the limit is exceeded.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - windowSec * 1000);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "windowStart") VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."windowStart" < ${windowStart} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimitBucket"."windowStart" < ${windowStart} THEN ${now} ELSE "RateLimitBucket"."windowStart" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 0) <= limit;
}

/** Guard for public form actions: per-IP rate limit with a security event when exceeded. */
export async function guardAction(name: string, limit = 10, windowSec = 600): Promise<boolean> {
  const { ip } = await requestMeta();
  const ok = await rateLimit(`${name}:${ip ?? "unknown"}`, limit, windowSec);
  if (!ok) await securityEvent("RATE_LIMITED", "LOW", { metadata: { action: name } });
  return ok;
}

/** Detect many failed logins from one IP across different accounts (credential stuffing). */
export async function detectIpSpray(ip: string | null) {
  if (!ip) return;
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const recent = await db.securityEvent.findMany({
    where: { type: "LOGIN_FAILED", ip, createdAt: { gte: since } },
    select: { email: true },
  });
  const distinct = new Set(recent.map((r) => r.email)).size;
  if (recent.length >= 15 || distinct >= 5) {
    const already = await db.securityEvent.count({ where: { type: "SUSPICIOUS_IP_ACTIVITY", ip, createdAt: { gte: since } } });
    if (!already) {
      await securityEvent("SUSPICIOUS_IP_ACTIVITY", "HIGH", {
        metadata: { failedAttempts: recent.length, distinctAccounts: distinct, windowMinutes: 15 },
      });
    }
  }
}

export { STAFF_ROLES };

/** Minutes an IP stays restricted from signing in after SUSPICIOUS_IP_ACTIVITY is raised for it. */
export const IP_RESTRICTION_MINUTES = 30;

/** True while the IP has an active suspicious-activity flag. Restricts sign-in only; public pages stay available. */
export async function isIpRestricted(ip: string | null): Promise<boolean> {
  if (!ip) return false;
  const since = new Date(Date.now() - IP_RESTRICTION_MINUTES * 60_000);
  return (await db.securityEvent.count({ where: { type: "SUSPICIOUS_IP_ACTIVITY", ip, createdAt: { gte: since } } })) > 0;
}
