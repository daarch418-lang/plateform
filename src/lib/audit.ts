import "server-only";
import { appendChained } from "./ledger";
import { requestMeta } from "./request";

type Actor = { id: string; role: string } | null;

export async function audit(
  actor: Actor,
  action: string,
  entityType: string,
  entityId?: string | null,
  metadata?: Record<string, unknown>,
) {
  const meta = await requestMeta();
  await appendChained("auditLog", 7301, {
    actorId: actor?.id ?? null,
    actorRole: actor?.role ?? null,
    action,
    entityType,
    entityId: entityId ?? null,
    metadata: metadata ?? null,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });
}
