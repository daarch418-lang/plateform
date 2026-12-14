/* eslint-disable @next/next/no-img-element */
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { mfaQr } from "@/lib/mfa";
import { getProfile } from "@/lib/settings";
import { isStaff } from "@/lib/rbac";
import { dateTime } from "@/lib/format";
import { Panel } from "@/components/dash/ui";
import { startMfa, revokeSession } from "../actions";
import { ConfirmMfaForm, DisableMfaForm, PasswordForm } from "./Forms";

export const metadata = { title: "Account security" };

export default async function Security({ searchParams }: { searchParams: Promise<{ required?: string }> }) {
  const { user, session } = await requireUser();
  const required = (await searchParams).required;
  const p = await getProfile();
  const pending = !user.mfaEnabled && user.mfaSecretEnc ? decrypt(user.mfaSecretEnc) : null;
  const qr = pending ? await mfaQr(user.email, p.brandName, pending) : null;
  const [sessions, recoveryLeft] = await Promise.all([
    db.session.findMany({ where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: "desc" } }),
    db.mfaRecoveryCode.count({ where: { userId: user.id, usedAt: null } }),
  ]);
  return (
    <>
      <h1 className="text-[32px] font-medium tracking-tight">Account security</h1>
      <p className="mt-1 text-[14px] text-mute">{user.email}</p>
      {required && !user.mfaEnabled && <p className="mt-6 border-l-4 border-red-700 bg-red-50 px-4 py-3 text-[14px]">Staff accounts must use two-step verification before accessing the administration dashboard.</p>}

      <div className="mt-8 space-y-6">
        <Panel title="Two-step verification">
          {user.mfaEnabled ? (
            <div className="space-y-6">
              <p className="text-[14px]"><span className="badge bg-ink text-white mr-2">On</span>Authenticator app · {recoveryLeft} recovery codes remaining</p>
              {!isStaff(user.role) && <DisableMfaForm />}
            </div>
          ) : qr && pending ? (
            <div className="grid gap-8 md:grid-cols-[220px_1fr]">
              <img src={qr} alt="QR code for your authenticator app" width={220} height={220} className="border border-ink/10" />
              <div className="space-y-4 text-[14px]">
                <p>1. Scan this QR code with an authenticator app (such as 1Password, Google Authenticator, Microsoft Authenticator or Authy).</p>
                <p>Can&apos;t scan? Enter this key manually:<br /><code className="mt-1 inline-block bg-paper-grey px-2 py-1 font-mono text-[13px] break-all">{pending.match(/.{1,4}/g)?.join(" ")}</code></p>
                <p>2. Enter the 6-digit code it shows:</p>
                <ConfirmMfaForm />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[14px] text-ink/70 max-w-lg">Add a second step at sign-in using an authenticator app. Strongly recommended for all accounts; required for staff.</p>
              <form action={startMfa}><button className="btn-dark btn-sm">Set up</button></form>
            </div>
          )}
        </Panel>

        <Panel title="Password"><PasswordForm /></Panel>

        <Panel title="Active sessions">
          <ul className="divide-y divide-ink/10 -my-2">
            {sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]">
                <div>
                  <p className="font-semibold">{s.userAgent?.slice(0, 80) ?? "Unknown device"} {s.id === session.id && <span className="badge bg-brand-yellow ml-2">This device</span>}</p>
                  <p className="text-[12px] text-mute">Signed in {dateTime(s.createdAt)} · last active {dateTime(s.lastSeenAt)}</p>
                </div>
                {s.id !== session.id && <form action={revokeSession}><input type="hidden" name="id" value={s.id} /><button className="btn-outline-dark btn-sm">Sign out</button></form>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
