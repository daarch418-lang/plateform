/**
 * Creates the first Super Administrator, interactively and without storing the password anywhere.
 *   INITIAL_ADMIN_EMAIL=ops@yourco.com INITIAL_ADMIN_NAME="Jane Doe" npm run create-admin
 * You will be prompted for a password (hidden). Two-step verification is enforced at first sign-in.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";

const db = new PrismaClient();

function askHidden(q: string): Promise<string> {
  let muted = false;
  const out = new Writable({ write(chunk, enc, cb) { if (!muted) process.stdout.write(chunk, enc); cb(); } });
  const rl = createInterface({ input: process.stdin, output: out, terminal: true });
  return new Promise((resolve) => { rl.question(q, (a) => { rl.close(); process.stdout.write("\n"); resolve(a); }); muted = true; });
}

async function main() {
  const email = (process.env.INITIAL_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const name = (process.env.INITIAL_ADMIN_NAME ?? "").trim();
  if (!email || !name) throw new Error("Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_NAME.");
  if (await db.user.findUnique({ where: { email } })) throw new Error("A user with that email already exists.");
  const pw = await askHidden("Password (min 12 chars, letter + number): ");
  if (pw.length < 12 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new Error("Password does not meet the policy.");
  if (pw !== (await askHidden("Confirm password: "))) throw new Error("Passwords do not match.");
  await db.user.create({
    data: { email, name, role: "SUPER_ADMIN", emailVerifiedAt: new Date(), passwordHash: await hash(pw, { memoryCost: 19456, timeCost: 2, parallelism: 1 }), employee: { create: { title: "Super Administrator" } } },
  });
  console.log(`Super Administrator ${email} created. Sign in at /login and set up two-step verification.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => db.$disconnect());
