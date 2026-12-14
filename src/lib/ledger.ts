import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { sha256 } from "./crypto";

/** Canonical JSON (sorted keys) so the hash is stable. */
function canonical(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v ?? null);
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
}

export const GENESIS = "0".repeat(64);

export function chainHash(prevHash: string, record: Record<string, unknown>) {
  return sha256(prevHash + canonical(record));
}

/**
 * Append a row to a hash-chained, append-only table. An advisory lock serialises
 * writers so each row links to the true previous row.
 */
export async function appendChained<T extends "auditLog" | "securityEvent">(
  table: T,
  lockId: number,
  record: Record<string, unknown>,
) {
  // Normalise metadata exactly as PostgreSQL JSON will store it (drops undefined keys),
  // so the hash computed now matches the hash recomputed from the stored row.
  if (record.metadata != null) record = { ...record, metadata: JSON.parse(JSON.stringify(record.metadata)) };
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`;
    const model = tx[table] as unknown as {
      findFirst: (a: object) => Promise<{ hash: string } | null>;
      create: (a: object) => Promise<unknown>;
    };
    const last = await model.findFirst({ orderBy: { id: "desc" }, select: { hash: true } });
    const prevHash = last?.hash ?? GENESIS;
    const createdAt = new Date();
    const hash = chainHash(prevHash, { ...record, createdAt: createdAt.toISOString() });
    return model.create({
      data: { ...record, metadata: (record.metadata as Prisma.InputJsonValue) ?? Prisma.JsonNull, createdAt, prevHash, hash },
    });
  });
}

/** Re-computes the chain and returns the first broken row id, if any. */
export async function verifyChain(table: "auditLog" | "securityEvent", fields: string[]) {
  const model = db[table] as unknown as { findMany: (a: object) => Promise<Record<string, unknown>[]> };
  let prev = GENESIS;
  let cursor: bigint | undefined;
  let checked = 0;
  for (;;) {
    const rows = await model.findMany({
      orderBy: { id: "asc" },
      take: 1000,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    if (!rows.length) break;
    for (const r of rows) {
      const rec: Record<string, unknown> = {};
      for (const f of fields) rec[f] = r[f] ?? null;
      rec.createdAt = (r.createdAt as Date).toISOString();
      const expected = chainHash(prev, rec);
      if (r.prevHash !== prev || r.hash !== expected) return { ok: false as const, brokenAt: String(r.id), checked };
      prev = r.hash as string;
      checked++;
    }
    cursor = rows[rows.length - 1].id as bigint;
  }
  return { ok: true as const, checked };
}

export const AUDIT_FIELDS = ["actorId", "actorRole", "action", "entityType", "entityId", "metadata", "ip", "userAgent"];
export const SECURITY_FIELDS = ["type", "severity", "userId", "email", "ip", "userAgent", "path", "metadata"];
