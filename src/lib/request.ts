import "server-only";
import { headers } from "next/headers";
import { env } from "./env";

/**
 * Client IP as observed by the server.
 *
 * Production always runs behind a TLS-terminating proxy or load balancer that appends the real
 * client address to X-Forwarded-For. Only the entry added by the N trusted hops
 * (a positive integer TRUSTED_PROXY_HOPS) is used, so anything a client puts in the header
 * itself is ignored. Without a valid proxy count, production treats the address as unknown.
 *
 * Alternatively CLIENT_IP_HEADER names a header the hosting platform always sets itself and that clients
 * cannot inject — on Vercel, x-vercel-forwarded-for (used automatically there). It takes precedence when configured.
 *
 * With 0 hops (local development only) Next.js fills X-Forwarded-For with the socket address when the
 * client has not sent one; that value is used as-is and is not trustworthy, which is acceptable locally.
 */
export async function requestMeta() {
  const h = await headers();
  const xff = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  let ip: string | null = null;
  if (env.clientIpHeader) {
    ip = h.get(env.clientIpHeader)?.split(",")[0]?.trim() || null;
  } else if (Number.isSafeInteger(env.trustedProxyHops) && env.trustedProxyHops > 0) {
    ip = xff.length >= env.trustedProxyHops ? xff[xff.length - env.trustedProxyHops] : null;
  } else if (process.env.NODE_ENV !== "production") {
    ip = xff[xff.length - 1] ?? null;
  }
  return {
    ip: ip ? ip.slice(0, 64) : null,
    userAgent: (h.get("user-agent") ?? "").slice(0, 400) || null,
    path: h.get("x-pathname") ?? null,
  };
}
