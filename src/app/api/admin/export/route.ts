import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { can, isStaff, type Permission } from "@/lib/rbac";
import { audit } from "@/lib/audit";

const PERM: Record<string, Permission> = { shipments: "shipments.view", invoices: "invoices.view", quotes: "quotes.manage", vault: "vault.view", customers: "customers.view" };

function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    let s = v instanceof Date ? v.toISOString() : v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // prevent spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
}

export async function GET(req: NextRequest) {
  const s = await getSession();
  const u = s?.user;
  const type = req.nextUrl.searchParams.get("type") ?? "";
  if (!s || s.mfaPending || !u || !isStaff(u.role) || !u.mfaEnabled || !can(u.role, "reports.export") || !PERM[type] || !can(u.role, PERM[type])) return new NextResponse("Forbidden", { status: 403 });
  const from = req.nextUrl.searchParams.get("from"), to = req.nextUrl.searchParams.get("to");
  const range = { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(`${to}T23:59:59Z`) } : {}) };
  const created = from || to ? { createdAt: range } : {};
  let rows: Record<string, unknown>[] = [];
  if (type === "shipments") rows = (await db.shipment.findMany({ where: created, orderBy: { createdAt: "asc" }, include: { customer: { select: { accountNumber: true } } } })).map((x) => ({ trackingRef: x.trackingRef, account: x.customer.accountNumber, method: x.method, origin: `${x.originCity}, ${x.originCountry}`, destination: `${x.destinationCity}, ${x.destinationCountry}`, pieces: x.pieces, weightLbs: x.weightLbs, status: x.status, booked: x.bookingDate, eta: x.estimatedDelivery, delivered: x.deliveredAt }));
  if (type === "invoices") rows = (await db.invoice.findMany({ where: created, orderBy: { createdAt: "asc" }, include: { customer: { select: { accountNumber: true } } } })).map((x) => ({ number: x.number, account: x.customer.accountNumber, kind: x.kind, status: x.status, subtotalUSD: x.subtotalCents / 100, taxUSD: x.taxCents / 100, totalUSD: x.totalCents / 100, issued: x.issuedAt, due: x.dueAt, paid: x.paidAt }));
  if (type === "quotes") rows = (await db.quotation.findMany({ where: created, orderBy: { createdAt: "asc" } })).map((x) => ({ reference: x.reference, company: x.companyName, method: x.method, origin: `${x.originCity}, ${x.originCountry}`, destination: `${x.destinationCity}, ${x.destinationCountry}`, status: x.status, amountUSD: x.quotedAmountCents != null ? x.quotedAmountCents / 100 : "", received: x.createdAt }));
  if (type === "vault") rows = (await db.vaultInventory.findMany({ where: created, orderBy: { createdAt: "asc" }, include: { location: { select: { code: true } }, customer: { select: { accountNumber: true } } } })).map((x) => ({ reference: x.reference, account: x.customer.accountNumber, description: x.description, category: x.category, quantity: x.quantity, location: x.location.code, status: x.status, intake: x.intakeAt, released: x.releasedAt }));
  if (type === "customers") rows = (await db.customer.findMany({ where: created, orderBy: { createdAt: "asc" }, include: { user: { select: { name: true, email: true } } } })).map((x) => ({ account: x.accountNumber, name: x.user.name, company: x.companyName, email: x.user.email, state: x.state, country: x.country, registered: x.createdAt }));
  await audit({ id: u.id, role: u.role }, "report.export", "Report", type, { from, to, rows: rows.length });
  return new NextResponse(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
