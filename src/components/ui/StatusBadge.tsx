import { STATUS_LABEL, humanize } from "@/lib/format";
import type { ShipmentStatus } from "@prisma/client";

const TONE: Record<string, string> = {
  DELIVERED: "bg-ink text-white", PAID: "bg-ink text-white", COMPLETED: "bg-ink text-white", RESOLVED: "bg-ink text-white", IN_STORAGE: "bg-ink text-white", ACTIVE: "bg-ink text-white", APPROVED: "bg-ink text-white", CONFIRMED: "bg-ink text-white", ACCEPTED: "bg-ink text-white", QUOTED: "bg-brand-yellow text-ink",
  IN_TRANSIT: "bg-brand-yellow text-ink", OUT_FOR_DELIVERY: "bg-brand-yellow text-ink", ISSUED: "bg-brand-yellow text-ink", OPEN: "bg-brand-yellow text-ink", REQUESTED: "bg-brand-yellow text-ink", NEW: "bg-brand-yellow text-ink",
  CANCELLED: "bg-red-100 text-red-800", VOID: "bg-red-100 text-red-800", ON_HOLD: "bg-red-100 text-red-800", DENIED: "bg-red-100 text-red-800", REJECTED: "bg-red-100 text-red-800", DECLINED: "bg-red-100 text-red-800",
  HIGH: "bg-red-100 text-red-800", CRITICAL: "bg-red-700 text-white", URGENT: "bg-red-700 text-white", MEDIUM: "bg-orange-100 text-orange-900",
};

export function StatusBadge({ status }: { status: string }) {
  const label = (STATUS_LABEL as Record<string, string>)[status as ShipmentStatus] ?? humanize(status);
  return <span className={`badge ${TONE[status] ?? "bg-paper-grey text-ink"}`}>{label}</span>;
}
