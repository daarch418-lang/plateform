import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { can, isStaff } from "@/lib/rbac";
import { signedUrl } from "@/lib/storage";
import { audit } from "@/lib/audit";
import { securityEvent } from "@/lib/security";

/** Authorises the request, then redirects to a short-lived signed URL. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s || s.mfaPending || !s.user.emailVerifiedAt) return new NextResponse("Unauthorized", { status: 401 });
  const doc = await db.document.findUnique({ where: { id: (await params).id } });
  const u = s.user;
  const allowed = !!doc && (
    (isStaff(u.role) && u.mfaEnabled && (can(u.role, "documents.manage") || can(u.role, "shipments.view") || can(u.role, "vault.view"))) ||
    (!isStaff(u.role) && doc.visibleToCustomer && !!u.customer && doc.customerId === u.customer.id)
  );
  if (!doc || !allowed) {
    if (doc) await securityEvent("FORBIDDEN_ACCESS", "MEDIUM", { userId: u.id, email: u.email, metadata: { documentId: doc.id } });
    return new NextResponse("Not found", { status: 404 });
  }
  await audit({ id: u.id, role: u.role }, "document.download", "Document", doc.id);
  return NextResponse.redirect(new URL(await signedUrl(doc.storageKey, doc.fileName, 120), process.env.APP_URL || "http://localhost:3000"), 303);
}
