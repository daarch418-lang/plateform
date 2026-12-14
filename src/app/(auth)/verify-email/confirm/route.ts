import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { env } from "@/lib/env";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const base = env.appUrl;
  if (!token || token.length > 100) return NextResponse.redirect(`${base}/login`);
  const t = await db.verificationToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!t || t.type !== "EMAIL_VERIFY" || t.usedAt || t.expiresAt < new Date()) return NextResponse.redirect(`${base}/verify-email`);
  await db.$transaction([
    db.verificationToken.update({ where: { id: t.id }, data: { usedAt: new Date() } }),
    db.user.update({ where: { id: t.userId }, data: { emailVerifiedAt: new Date() } }),
  ]);
  return NextResponse.redirect(`${base}/portal`);
}
