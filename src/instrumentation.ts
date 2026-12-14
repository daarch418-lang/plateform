/** Runs once when the server starts: refuse to boot in production with missing secrets. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { REQUIRED_IN_PRODUCTION } = await import("./lib/env");
  const missing = REQUIRED_IN_PRODUCTION.filter((k) => !process.env[k]?.trim());
  if (missing.length) throw new Error(`Refusing to start: missing environment variables ${missing.join(", ")}`);
  if (!process.env.APP_URL!.startsWith("https://")) throw new Error("Refusing to start: APP_URL must use https:// in production");
  if (!(Number(process.env.TRUSTED_PROXY_HOPS) >= 1)) {
    throw new Error("Refusing to start: set TRUSTED_PROXY_HOPS to the number of proxies/load balancers in front of the app (usually 1). Without it, client IP addresses in security logs cannot be trusted.");
  }
  for (const k of ["APP_ENCRYPTION_KEY", "APP_SIGNING_KEY"]) {
    if (Buffer.from(process.env[k]!, "base64").length !== 32) throw new Error(`${k} must be 32 random bytes, base64-encoded`);
  }
}
