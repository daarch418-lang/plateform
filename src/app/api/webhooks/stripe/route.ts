import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { stripe, paymentsEnabled } from "@/lib/stripe";
import { securityEvent } from "@/lib/security";
import { audit } from "@/lib/audit";
import { notifyCustomer, notifyStaff } from "@/lib/notify";

export async function POST(req: Request) {
  if (!paymentsEnabled() || !env.stripe.webhookSecret) return new NextResponse("Payments not configured", { status: 503 });
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", env.stripe.webhookSecret);
  } catch {
    await securityEvent("WEBHOOK_SIGNATURE_INVALID", "HIGH", { metadata: { provider: "stripe" } });
    return new NextResponse("Invalid signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const cs = event.data.object as Stripe.Checkout.Session;
    if (cs.payment_status !== "paid") return NextResponse.json({ received: true });
    const payment = await db.payment.findUnique({ where: { providerRef: cs.id }, include: { invoice: true } });
    if (!payment || payment.status === "SUCCEEDED") return NextResponse.json({ received: true });
    if (cs.amount_total !== payment.invoice.totalCents) {
      await securityEvent("WEBHOOK_SIGNATURE_INVALID", "HIGH", { metadata: { reason: "amount-mismatch", invoice: payment.invoice.number } });
      return NextResponse.json({ received: true });
    }
    let receiptUrl: string | null = null;
    if (typeof cs.payment_intent === "string") {
      const pi = await stripe().paymentIntents.retrieve(cs.payment_intent, { expand: ["latest_charge"] });
      receiptUrl = (pi.latest_charge as Stripe.Charge | null)?.receipt_url ?? null;
    }
    await db.$transaction([
      db.payment.update({ where: { id: payment.id }, data: { status: "SUCCEEDED", receiptUrl } }),
      db.invoice.update({ where: { id: payment.invoiceId }, data: { status: "PAID", paidAt: new Date() } }),
    ]);
    await audit(null, "invoice.paid", "Invoice", payment.invoiceId, { provider: "stripe", session: cs.id });
    await notifyCustomer(payment.invoice.customerId, "Payment received", `Thank you — invoice ${payment.invoice.number} is paid.`, `/portal/invoices/${payment.invoiceId}`);
    await notifyStaff(["FINANCE_OFFICER"], "Invoice paid", payment.invoice.number, `/admin/invoices/${payment.invoiceId}`);
  }
  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const cs = event.data.object as Stripe.Checkout.Session;
    await db.payment.updateMany({ where: { providerRef: cs.id, status: "PENDING" }, data: { status: "FAILED" } });
  }
  return NextResponse.json({ received: true });
}
