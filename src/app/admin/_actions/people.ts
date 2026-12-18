"use server";

import { revalidatePath } from "next/cache";
import type { RoleKey } from "@prisma/client";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { staffActor, revokeAllSessions } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { securityEvent } from "@/lib/security";
import { randomToken, sha256 } from "@/lib/crypto";
import { hashPassword } from "@/lib/auth";
import { mailAvailable, trySendMail } from "@/lib/mail";
import { STAFF_ROLES, ROLES } from "@/lib/rbac";
import { email as emailSchema } from "@/lib/validation";
import type { FormState } from "@/components/ui/Form";
import { s } from "./util";

/** Invites an employee: the account gets an unusable random password and a set-password link by email. */
export async function inviteEmployee(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("employees.manage");
  if (!mailAvailable()) return { message: "Invitation email is temporarily unavailable." };
  const email = emailSchema.safeParse(s(fd, "email"));
  const name = s(fd, "name"), title = s(fd, "title"), role = s(fd, "role") as RoleKey;
  if (!email.success || !name || !title || !STAFF_ROLES.includes(role)) return { message: "Name, email, job title and a staff role are required." };
  if (role === "SUPER_ADMIN" && actor.role !== "SUPER_ADMIN") return { message: "Only a Super Administrator can grant that role." };
  if (await db.user.findUnique({ where: { email: email.data } })) return { message: "An account with that email already exists." };
  const user = await db.user.create({
    data: { email: email.data, name, role, passwordHash: await hashPassword(randomToken(32)), emailVerifiedAt: new Date(), employee: { create: { title, department: s(fd, "department") || null } } },
  });
  const token = randomToken(32);
  await db.verificationToken.create({ data: { userId: user.id, type: "PASSWORD_RESET", tokenHash: sha256(token), expiresAt: new Date(Date.now() + 72 * 3600_000) } });
  const sent = await trySendMail({ to: user.email, subject: "Your staff account invitation", text: `Hello ${name},\n\nAn account has been created for you as ${ROLES[role].name}. Set your password within 72 hours:\n${env.appUrl}/reset-password?token=${token}\n\nYou will be asked to set up two-step verification on first sign-in.` });
  await audit(actor, "employee.invite", "User", user.id, { role });
  revalidatePath("/admin/employees");
  if (!sent) return { message: `The account for ${user.email} was created, but the invitation email could not be sent. Check the email settings, then use "Forgot password" on the sign-in page with that address to send a set-password link.` };
  return { ok: true, message: `Invitation sent to ${user.email}.` };
}

export async function changeRole(fd: FormData) {
  const actor = await staffActor("employees.manage");
  const id = s(fd, "id"), role = s(fd, "role") as RoleKey;
  const target = await db.user.findUnique({ where: { id } });
  if (!target || target.id === actor.id || !STAFF_ROLES.includes(role) || target.role === "CUSTOMER") return;
  if ((role === "SUPER_ADMIN" || target.role === "SUPER_ADMIN") && actor.role !== "SUPER_ADMIN") return;
  await db.user.update({ where: { id }, data: { role } });
  await revokeAllSessions(id, "role-change");
  await securityEvent("ROLE_CHANGED", "MEDIUM", { userId: id, email: target.email, metadata: { from: target.role, to: role, by: actor.id } });
  await audit(actor, "employee.role", "User", id, { from: target.role, to: role });
  revalidatePath("/admin/employees");
}

export async function setUserDisabled(fd: FormData) {
  const id = s(fd, "id");
  const target = await db.user.findUnique({ where: { id } });
  if (!target) return;
  const actor = await staffActor(target.role === "CUSTOMER" ? "customers.manage" : "employees.manage");
  if (target.id === actor.id || (target.role === "SUPER_ADMIN" && actor.role !== "SUPER_ADMIN")) return;
  const disable = s(fd, "disable") === "1";
  await db.user.update({ where: { id }, data: { disabledAt: disable ? new Date() : null, failedLoginCount: 0, lockedUntil: null } });
  if (disable) await revokeAllSessions(id, "disabled-by-admin");
  await audit(actor, disable ? "user.disable" : "user.enable", "User", id, { reason: s(fd, "reason") });
  revalidatePath("/admin/employees");
  revalidatePath("/admin/customers", "layout");
}

export async function forceSignOut(fd: FormData) {
  const id = s(fd, "id");
  const actor = await staffActor("security.view");
  await revokeAllSessions(id, "forced-by-admin");
  await securityEvent("SESSION_REVOKED", "MEDIUM", { userId: id, metadata: { by: actor.id, scope: "all" } });
  await audit(actor, "user.force-signout", "User", id);
  revalidatePath("/admin/security");
}

export async function unlockUser(fd: FormData) {
  const actor = await staffActor("customers.manage");
  const id = s(fd, "id");
  await db.user.update({ where: { id }, data: { lockedUntil: null, failedLoginCount: 0 } });
  await audit(actor, "user.unlock", "User", id);
  revalidatePath("/admin/customers", "layout");
}

/**
 * Clears a user's MFA after an out-of-band identity check (lost authenticator AND recovery codes).
 * Super Administrator only; not on one's own account. All sessions end; staff must re-enrol at next sign-in.
 */
export async function resetMfa(fd: FormData) {
  const actor = await staffActor("employees.manage");
  if (actor.role !== "SUPER_ADMIN") return;
  const id = s(fd, "id");
  if (!id || id === actor.id) return;
  const target = await db.user.findUnique({ where: { id }, select: { id: true, email: true, mfaEnabled: true } });
  if (!target || !target.mfaEnabled) return;
  await db.$transaction([
    db.user.update({ where: { id }, data: { mfaEnabled: false, mfaSecretEnc: null } }),
    db.mfaRecoveryCode.deleteMany({ where: { userId: id } }),
  ]);
  await revokeAllSessions(id, "mfa-reset-by-admin");
  await audit(actor, "user.mfa_reset", "User", id);
  await securityEvent("MFA_DISABLED", "HIGH", { userId: id, email: target.email, metadata: { resetBy: actor.id } });
  await trySendMail({ to: target.email, subject: "Two-step verification was reset", text: "An administrator reset two-step verification on your account after verifying your identity. You will be asked to set it up again when you next sign in. If you did not request this, contact your administrator immediately." });
  revalidatePath("/admin/employees");
}
