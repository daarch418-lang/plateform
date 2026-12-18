"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import {
  createSession, destroySession, dummyVerify, getSession, hashPassword, passwordProblem, revokeAllSessions,
  verifyPassword, MAX_FAILED_LOGINS, LOCKOUT_MINUTES, SESSION_COOKIE,
} from "@/lib/auth";
import { randomToken, sha256 } from "@/lib/crypto";
import { verifyTotp } from "@/lib/mfa";
import { mailAvailable, sendMail, trySendMail } from "@/lib/mail";
import { ref } from "@/lib/refs";
import { detectIpSpray, guardAction, isIpRestricted, rateLimit, securityEvent } from "@/lib/security";
import { requestMeta } from "@/lib/request";
import { email as emailSchema, fieldErrors } from "@/lib/validation";
import { isStaff } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import type { FormState } from "@/components/ui/Form";

const GENERIC_LOGIN_ERROR = "Incorrect email or password.";

function safeNext(n: FormDataEntryValue | null, fallback: string) {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : fallback;
}

async function issueToken(userId: string, type: "EMAIL_VERIFY" | "PASSWORD_RESET", hours: number) {
  const token = randomToken(32);
  await db.verificationToken.updateMany({ where: { userId, type, usedAt: null }, data: { usedAt: new Date() } });
  await db.verificationToken.create({ data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + hours * 3600_000) } });
  return token;
}

async function sendVerification(user: { id: string; email: string; name: string }): Promise<boolean> {
  const token = await issueToken(user.id, "EMAIL_VERIFY", 24);
  return trySendMail({
    to: user.email,
    subject: "Confirm your email address",
    text: `Hello ${user.name},\n\nConfirm your email address to activate your account:\n${env.appUrl}/verify-email/confirm?token=${token}\n\nThis link expires in 24 hours. If you did not create an account, ignore this email.`,
  });
}

// ───────────────────────── Register ─────────────────────────

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  email: emailSchema,
  companyName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  password: z.string(),
  terms: z.literal("on", { error: "Please accept the terms" }),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  if (!mailAvailable()) return { message: "Account registration is temporarily unavailable." };
  if (!(await guardAction("register", 5, 3600))) return { message: "Too many sign-up attempts from your connection. Please try later." };
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== "")) as Record<string, string>;
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const pwErr = passwordProblem(parsed.data.password);
  if (pwErr) return { message: pwErr, errors: { password: pwErr } };
  const d = parsed.data;

  const existing = await db.user.findUnique({ where: { email: d.email } });
  if (existing) {
    // Do not reveal whether an email is registered; tell the owner instead.
    await sendMail({ to: d.email, subject: "Sign-up attempt on your account", text: `Someone tried to create an account with this email address. If this was you, sign in or reset your password at ${env.appUrl}/forgot-password.` }).catch(() => undefined);
    return { ok: true, message: "Check your inbox: we have sent you an email with the next step." };
  }

  const user = await db.user.create({
    data: {
      email: d.email, name: d.name, phone: d.phone, passwordHash: await hashPassword(d.password), role: "CUSTOMER",
      customer: { create: { accountNumber: ref.account(), companyName: d.companyName } },
    },
  });
  await audit({ id: user.id, role: "CUSTOMER" }, "user.register", "User", user.id);
  // If the email fails, the account still exists; the next page offers "Resend email".
  const sent = await sendVerification(user);
  await createSession(user.id, user.role, false);
  redirect(sent ? "/verify-email" : "/verify-email?unsent=1");
}

// ───────────────────────── Login ─────────────────────────

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  const next = safeNext(fd.get("next"), "");
  const { ip } = await requestMeta();

  if (!(await rateLimit(`login-ip:${ip ?? "unknown"}`, 30, 900)) || !(await rateLimit(`login-email:${email}`, 10, 900))) {
    await securityEvent("RATE_LIMITED", "MEDIUM", { email, metadata: { action: "login" } });
    return { message: "Too many sign-in attempts. Please wait 15 minutes and try again." };
  }
  if (await isIpRestricted(ip)) {
    await securityEvent("RATE_LIMITED", "MEDIUM", { email, metadata: { action: "login", reason: "ip-restricted" } });
    return { message: "Too many sign-in attempts. Please try again in 30 minutes." };
  }
  if (!email || !password) return { message: GENERIC_LOGIN_ERROR };

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    await dummyVerify();
    await securityEvent("LOGIN_FAILED", "LOW", { email, metadata: { reason: "unknown-account" } });
    await detectIpSpray(ip);
    return { message: GENERIC_LOGIN_ERROR };
  }
  if (user.disabledAt) {
    await dummyVerify();
    await securityEvent("LOGIN_FAILED", "MEDIUM", { userId: user.id, email, metadata: { reason: "disabled-account" } });
    return { message: GENERIC_LOGIN_ERROR };
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await securityEvent("LOGIN_FAILED", "MEDIUM", { userId: user.id, email, metadata: { reason: "locked" } });
    return { message: `This account is temporarily locked after repeated failed sign-ins. Try again later or reset your password.` };
  }

  if (!(await verifyPassword(user.passwordHash, password))) {
    const failed = user.failedLoginCount + 1;
    const lock = failed >= MAX_FAILED_LOGINS;
    await db.user.update({
      where: { id: user.id },
      data: { failedLoginCount: lock ? 0 : failed, lockedUntil: lock ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : undefined },
    });
    await securityEvent("LOGIN_FAILED", isStaff(user.role) ? "MEDIUM" : "LOW", { userId: user.id, email, metadata: { reason: "bad-password", attempt: failed } });
    if (lock) {
      await securityEvent("ACCOUNT_LOCKED", isStaff(user.role) ? "CRITICAL" : "HIGH", { userId: user.id, email, metadata: { minutes: LOCKOUT_MINUTES } });
      await sendMail({ to: user.email, subject: "Your account was temporarily locked", text: `We locked your account for ${LOCKOUT_MINUTES} minutes after ${MAX_FAILED_LOGINS} failed sign-in attempts. If this wasn't you, reset your password: ${env.appUrl}/forgot-password` }).catch(() => undefined);
    }
    await detectIpSpray(ip);
    return { message: GENERIC_LOGIN_ERROR };
  }

  await db.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null } });
  await createSession(user.id, user.role, user.mfaEnabled);
  if (user.mfaEnabled) redirect(`/login/mfa${next ? `?next=${encodeURIComponent(next)}` : ""}`);

  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await securityEvent("LOGIN_SUCCEEDED", "INFO", { userId: user.id, email });
  redirect(next || (isStaff(user.role) ? "/admin" : "/portal"));
}

// ───────────────────────── MFA challenge ─────────────────────────

export async function verifyMfa(_: FormState, fd: FormData): Promise<FormState> {
  const s = await getSession();
  if (!s || !s.mfaPending) redirect("/login");
  if (!(await rateLimit(`mfa:${s.id}`, 6, 900))) {
    await revokeAllSessions(s.userId, "mfa-rate-limit");
    await securityEvent("MFA_FAILED", "HIGH", { userId: s.userId, email: s.user.email, metadata: { reason: "too-many-attempts" } });
    redirect("/login?error=mfa");
  }
  const code = String(fd.get("code") ?? "").trim();
  let ok = !!s.user.mfaSecretEnc && verifyTotp(s.user.mfaSecretEnc, code);
  if (!ok && code.length >= 8) {
    const rc = await db.mfaRecoveryCode.findFirst({ where: { userId: s.userId, usedAt: null, codeHash: sha256(code.toUpperCase().replace(/[^A-Z0-9]/g, "")) } });
    if (rc) {
      await db.mfaRecoveryCode.update({ where: { id: rc.id }, data: { usedAt: new Date() } });
      await securityEvent("LOGIN_SUCCEEDED", "MEDIUM", { userId: s.userId, email: s.user.email, metadata: { via: "recovery-code" } });
      ok = true;
    }
  }
  if (!ok) {
    await securityEvent("MFA_FAILED", isStaff(s.user.role) ? "MEDIUM" : "LOW", { userId: s.userId, email: s.user.email });
    return { message: "That code is not valid. Check your authenticator app and try again." };
  }
  // Rotate the session token after the second factor (prevents session fixation).
  await db.session.update({ where: { id: s.id }, data: { revokedAt: new Date(), revokeCause: "mfa-upgrade" } });
  await createSession(s.userId, s.user.role, false);
  await db.user.update({ where: { id: s.userId }, data: { lastLoginAt: new Date() } });
  await securityEvent("LOGIN_SUCCEEDED", "INFO", { userId: s.userId, email: s.user.email, metadata: { mfa: true } });
  redirect(safeNext(fd.get("next"), isStaff(s.user.role) ? "/admin" : "/portal"));
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

// ───────────────────────── Email verification ─────────────────────────

export async function resendVerification(): Promise<FormState> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.user.emailVerifiedAt) redirect("/portal");
  if (!mailAvailable()) return { message: "Verification email is temporarily unavailable." };
  if (!(await rateLimit(`verify-resend:${s.userId}`, 3, 3600))) return { message: "Please wait before requesting another email." };
  if (!(await sendVerification(s.user))) return { message: "We couldn't send the email just now. Please try again in a few minutes." };
  return { ok: true, message: "A new verification link has been sent." };
}

// ───────────────────────── Password reset ─────────────────────────

export async function forgotPassword(_: FormState, fd: FormData): Promise<FormState> {
  if (!mailAvailable()) return { message: "Password reset email is temporarily unavailable." };
  const done = { ok: true, message: "If an account exists for that email, we have sent a password reset link. It expires in 1 hour." };
  if (!(await guardAction("forgot", 5, 3600))) return { message: "Too many requests from your connection. Please try later." };
  const parsed = emailSchema.safeParse(fd.get("email"));
  if (!parsed.success) return { message: "Enter a valid email address." };
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (!user || user.disabledAt) return done;
  if (!(await rateLimit(`forgot-user:${user.id}`, 3, 3600))) return done;
  const token = await issueToken(user.id, "PASSWORD_RESET", 1);
  await securityEvent("PASSWORD_RESET_REQUESTED", "LOW", { userId: user.id, email: user.email });
  await trySendMail({ to: user.email, subject: "Reset your password", text: `Reset your password using this link (valid for 1 hour):\n${env.appUrl}/reset-password?token=${token}\n\nIf you did not request this, you can ignore this email — your password will not change.` });
  return done;
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? "");
  const password = String(fd.get("password") ?? "");
  if (password !== String(fd.get("confirm") ?? "")) return { message: "Passwords do not match.", errors: { confirm: "Passwords do not match." } };
  const pwErr = passwordProblem(password);
  if (pwErr) return { message: pwErr, errors: { password: pwErr } };
  const t = await db.verificationToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!t || t.type !== "PASSWORD_RESET" || t.usedAt || t.expiresAt < new Date()) return { message: "This reset link is invalid or has expired. Please request a new one." };
  await db.$transaction([
    db.verificationToken.update({ where: { id: t.id }, data: { usedAt: new Date() } }),
    db.user.update({ where: { id: t.userId }, data: { passwordHash: await hashPassword(password), failedLoginCount: 0, lockedUntil: null, emailVerifiedAt: t.user.emailVerifiedAt ?? new Date() } }),
  ]);
  await revokeAllSessions(t.userId, "password-reset");
  (await cookies()).delete(SESSION_COOKIE);
  await securityEvent("PASSWORD_CHANGED", "MEDIUM", { userId: t.userId, email: t.user.email, metadata: { via: "reset" } });
  await sendMail({ to: t.user.email, subject: "Your password was changed", text: `Your password was just changed and all other sessions were signed out. If this was not you, contact us immediately.` }).catch(() => undefined);
  redirect("/login?reset=1");
}
