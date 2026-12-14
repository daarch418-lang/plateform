"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser, verifyPassword, hashPassword, passwordProblem, revokeAllSessions } from "@/lib/auth";
import { newMfaSecret, newRecoveryCodes, verifyTotp } from "@/lib/mfa";
import { securityEvent, rateLimit } from "@/lib/security";
import { audit } from "@/lib/audit";
import { isStaff } from "@/lib/rbac";
import { sendMail } from "@/lib/mail";
import type { FormState } from "@/components/ui/Form";

export type MfaState = (NonNullable<FormState> & { codes?: string[] }) | undefined;

export async function startMfa() {
  const { user } = await requireUser();
  if (user.mfaEnabled) return;
  await db.user.update({ where: { id: user.id }, data: { mfaSecretEnc: newMfaSecret().encrypted } });
  revalidatePath("/account/security");
}

export async function confirmMfa(_: MfaState, fd: FormData): Promise<MfaState> {
  const { user } = await requireUser();
  if (user.mfaEnabled || !user.mfaSecretEnc) return { message: "Start setup first." };
  if (!(await rateLimit(`mfa-setup:${user.id}`, 10, 900))) return { message: "Too many attempts. Try again in 15 minutes." };
  if (!verifyTotp(user.mfaSecretEnc, String(fd.get("code") ?? ""))) return { message: "That code didn't match. Check the time on your phone and try again." };
  const { codes, hashes } = newRecoveryCodes();
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { mfaEnabled: true } }),
    db.mfaRecoveryCode.deleteMany({ where: { userId: user.id } }),
    db.mfaRecoveryCode.createMany({ data: hashes.map((codeHash) => ({ userId: user.id, codeHash })) }),
  ]);
  await securityEvent("MFA_ENABLED", "INFO", { userId: user.id, email: user.email });
  await audit({ id: user.id, role: user.role }, "mfa.enable", "User", user.id);
  return { ok: true, message: "Two-step verification is on. Save these recovery codes somewhere safe — each works once and they will not be shown again.", codes };
}

export async function disableMfa(_: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requireUser();
  if (isStaff(user.role)) return { message: "Two-step verification is mandatory for staff accounts." };
  if (!(await verifyPassword(user.passwordHash, String(fd.get("password") ?? ""))) || !user.mfaSecretEnc || !verifyTotp(user.mfaSecretEnc, String(fd.get("code") ?? ""))) {
    await securityEvent("MFA_FAILED", "MEDIUM", { userId: user.id, email: user.email, metadata: { action: "disable" } });
    return { message: "Password or code is incorrect." };
  }
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { mfaEnabled: false, mfaSecretEnc: null } }),
    db.mfaRecoveryCode.deleteMany({ where: { userId: user.id } }),
  ]);
  await securityEvent("MFA_DISABLED", "MEDIUM", { userId: user.id, email: user.email });
  await sendMail({ to: user.email, subject: "Two-step verification turned off", text: "Two-step verification was turned off for your account. If this wasn't you, reset your password immediately." }).catch(() => undefined);
  revalidatePath("/account/security");
  return { ok: true, message: "Two-step verification turned off." };
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const { user, session } = await requireUser();
  if (!(await rateLimit(`pwchange:${user.id}`, 5, 900))) return { message: "Too many attempts. Try again later." };
  const current = String(fd.get("current") ?? ""), next = String(fd.get("password") ?? "");
  if (!(await verifyPassword(user.passwordHash, current))) return { message: "Current password is incorrect.", errors: { current: "Incorrect" } };
  const p = passwordProblem(next);
  if (p) return { message: p, errors: { password: p } };
  if (next !== String(fd.get("confirm") ?? "")) return { message: "Passwords do not match.", errors: { confirm: "Does not match" } };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  await revokeAllSessions(user.id, "password-change", session.id);
  await securityEvent("PASSWORD_CHANGED", "LOW", { userId: user.id, email: user.email });
  await sendMail({ to: user.email, subject: "Your password was changed", text: "Your password was changed and your other sessions were signed out. If this wasn't you, contact us immediately." }).catch(() => undefined);
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}

export async function revokeSession(fd: FormData) {
  const { user } = await requireUser();
  const id = String(fd.get("id"));
  await db.session.updateMany({ where: { id, userId: user.id, revokedAt: null }, data: { revokedAt: new Date(), revokeCause: "user-revoked" } });
  await securityEvent("SESSION_REVOKED", "INFO", { userId: user.id, email: user.email, metadata: { sessionId: id } });
  revalidatePath("/account/security");
}
