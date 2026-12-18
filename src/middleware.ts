import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIES = ["__Host-session", "session"];

/** Origin of the private S3 bucket, which admin uploads are sent to directly from the browser. */
function uploadOrigin(): string {
  const bucket = process.env.S3_BUCKET?.trim();
  if (!bucket) return "";
  const endpoint = process.env.S3_ENDPOINT?.trim();
  if (endpoint) return URL.canParse(endpoint) ? ` ${new URL(endpoint).origin}` : "";
  const region = process.env.S3_REGION?.trim() || "us-east-1";
  return ` https://${bucket}.s3.${region}.amazonaws.com https://${bucket}.s3.amazonaws.com`;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method.toUpperCase();

  // CSRF: state-changing requests must come from our own origin. (Server Actions also
  // perform this check; this covers API routes.) The Stripe webhook is signature-verified instead.
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && !pathname.startsWith("/api/webhooks/")) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) {
      return new NextResponse("Forbidden", { status: 403 });
    }
  }

  // Fast-path redirect for protected areas; real authorisation happens server-side in each layout.
  if ((pathname.startsWith("/portal") || pathname.startsWith("/admin") || pathname.startsWith("/account")) &&
      !SESSION_COOKIES.some((c) => req.cookies.has(c))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  // Content-Security-Policy with a per-request nonce for Next.js inline scripts.
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `media-src 'self' blob: https:`,
    `font-src 'self'`,
    `connect-src 'self'${uploadOrigin()}${dev ? " ws:" : ""}`,
    `frame-src https://www.openstreetmap.org`,
    `frame-ancestors 'none'`,
    `form-action 'self' https://checkout.stripe.com`,
    `base-uri 'self'`,
    `object-src 'none'`,
    dev ? "" : "upgrade-insecure-requests",
  ].filter(Boolean).join("; ");

  const reqHeaders = new Headers(req.headers);
  reqHeaders.set("x-nonce", nonce);
  reqHeaders.set("x-pathname", pathname);
  reqHeaders.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers: reqHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|media/|favicon.ico).*)", missing: [{ type: "header", key: "next-router-prefetch" }] }],
};
