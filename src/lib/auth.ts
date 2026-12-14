import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hash, verify } from "@node-rs/argon2";
import type { RoleKey } from "@prisma/client";
import { db } from "./db";
import { env } from "./env";
import { randomToken, sha256 } from "./crypto";
import { requestMeta } from "./request";
import { can, isStaff, type Permission } from "./rbac";
import { securityEvent } from "./security";

export const SESSION_COOKIE = env.isProd ? "__Host-session" : "session";
const STAFF_SESSION_HOURS = 12;
const CUSTOMER_SESSION_HOURS = 24 * 7;
const STAFF_IDLE_MINUTES = 60;
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;

export const hashPassword = (pw: string) => hash(pw, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const verifyPassword = (h: string, pw: string) => verify(h, pw).catch(() => false);

// Constant-time-ish dummy verification so unknown emails take as long as wrong passwords.
const DUMMY_HASH = hashPassword(randomToken());
export async function dummyVerify() {
  await verifyPassword(await DUMMY_HASH, "invalid-password-placeholder");
}

export async function createSession(userId: string, role: RoleKey, mfaPending: boolean) {
  const token = randomToken(32);
  const meta = await requestMeta();
  const hours = isStaff(role) ? STAFF_SESSION_HOURS : CUSTOMER_SESSION_HOURS;
  const expiresAt = new Date(Date.now() + hours * 3600_000);
  await db.session.create({
    data: { userId, tokenHash: sha256(token), mfaPending, ip: meta.ip, userAgent: meta.userAgent, expiresAt },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.updateMany({
      where: { tokenHash: sha256(token), revokedAt: null },
      data: { revokedAt: new Date(), revokeCause: "logout" },
    });
  }
  jar.delete(SESSION_COOKIE);
}

export async function revokeAllSessions(userId: string, cause: string, exceptSessionId?: string) {
  await db.session.updateMany({
    where: { userId, revokedAt: null, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
    data: { revokedAt: new Date(), revokeCause: cause },
  });
}

export const getSession = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { customer: true } } },
  });
  if (!session || session.revokedAt || session.expiresAt < new Date() || session.user.disabledAt) return null;

  const idleMs = Date.now() - session.lastSeenAt.getTime();
  if (isStaff(session.user.role) && idleMs > STAFF_IDLE_MINUTES * 60_000) {
    await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date(), revokeCause: "idle-timeout" } });
    return null;
  }
  if (idleMs > 5 * 60_000) {
    await db.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } });
  }
  return session;
});

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSession>>>["user"];

export async function currentUser() {
  const s = await getSession();
  return s && !s.mfaPending ? s.user : null;
}

export async function requireUser(next?: string) {
  const s = await getSession();
  if (!s) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  if (s.mfaPending) redirect("/login/mfa");
  if (!s.user.emailVerifiedAt) redirect("/verify-email");
  return { user: s.user, session: s };
}

export async function requireCustomer() {
  const { user, session } = await requireUser("/portal");
  if (isStaff(user.role)) redirect("/admin");
  if (!user.customer) redirect("/login");
  return { user, customer: user.customer, session };
}

export async function requireStaff(perm?: Permission) {
  const { user, session } = await requireUser("/admin");
  if (!isStaff(user.role)) {
    await securityEvent("FORBIDDEN_ACCESS", "MEDIUM", { userId: user.id, email: user.email, metadata: { area: "admin" } });
    redirect("/portal");
  }
  if (!user.mfaEnabled) redirect("/account/security?required=1");
  if (perm && !can(user.role, perm)) {
    await securityEvent("FORBIDDEN_ACCESS", "LOW", { userId: user.id, email: user.email, metadata: { permission: perm } });
    redirect("/admin?denied=1");
  }
  return { user, session };
}

/** For server actions: same as requireStaff but returns the actor shape used by audit(). */
export async function staffActor(perm: Permission) {
  const { user } = await requireStaff(perm);
  return { id: user.id, role: user.role, user };
}

export const PASSWORD_RULES = "At least 12 characters, including a letter and a number.";
export function passwordProblem(pw: string): string | null {
  if (pw.length < 12) return "Password must be at least 12 characters.";
  if (pw.length > 200) return "Password is too long.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return "Password must include a letter and a number.";
  return null;
}
