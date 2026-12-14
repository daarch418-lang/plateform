import "server-only";
import Stripe from "stripe";
import { env } from "./env";

let client: Stripe | null = null;
export const paymentsEnabled = () => !!env.stripe.secretKey;
export function stripe() {
  if (!env.stripe.secretKey) throw new Error("Payments are not configured (STRIPE_SECRET_KEY).");
  client ??= new Stripe(env.stripe.secretKey);
  return client;
}
