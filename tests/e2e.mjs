/**
 * End-to-end workflow test. Runs against a local dev server (npm run dev) using the
 * locally installed Google Chrome. Creates throwaway test data — run it ONLY against a
 * development database, then reset that database (see docs/TESTING_REPORT.md).
 *
 *   E2E_MAIL_LOG=/path/to/dev.log node tests/e2e.mjs
 */
import { chromium } from "playwright-core";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import otplibPkg from "otplib";
const otplib = otplibPkg;

const BASE = process.env.E2E_BASE ?? "http://localhost:3000";
const MAIL_LOG = process.env.E2E_MAIL_LOG;
const SHOTS = process.env.E2E_SHOTS ?? "tests/screenshots";
mkdirSync(SHOTS, { recursive: true });
const db = new PrismaClient();
const results = [];
const failPages = {}; // name -> () => page, for failure screenshots
const stamp = Date.now();
const custEmail = `e2e.customer.${stamp}@example.test`;
const cust2Email = `e2e.other.${stamp}@example.test`;
const adminEmail = `e2e.admin.${stamp}@example.test`;
const PW = "Correct-Horse-42-battery";

async function step(name, fn) {
  try { await fn(); results.push(["PASS", name]); console.log("PASS", name); }
  catch (e) {
    for (const [k, getPage] of Object.entries(failPages)) { try { await getPage()?.screenshot({ path: `${SHOTS}/FAIL-${results.length}-${k}.png`, fullPage: true }); } catch {} }
    results.push(["FAIL", name, String(e.message ?? e).split("\n")[0]]); console.log("FAIL", name, "-", String(e.message ?? e).split("\n")[0]); }
}
async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(900);
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const lastMailLink = (path) => {
  const log = readFileSync(MAIL_LOG, "utf8");
  const m = [...log.matchAll(new RegExp(`${BASE.replace(/[.:/]/g, "\\$&")}${path}\\?token=([\\w-]+)`, "g"))];
  expect(m.length, `no ${path} link in mail log`);
  return m[m.length - 1][0];
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
const desktop = { viewport: { width: 1440, height: 900 } };
const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

// ───────────── Public website ─────────────
{
  const ctx = await browser.newContext(desktop);
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && consoleErrors.push(`HTTP ${r.status()} ${r.url()}`));
  for (const [path, name] of [["/", "home"], ["/about", "about"], ["/services", "services"], ["/services/air-freight", "service-air"], ["/vault", "vault"], ["/videos", "videos"], ["/contact", "contact"], ["/quote", "quote"], ["/track", "track"], ["/login", "login"]]) {
    await step(`public page ${path} renders`, async () => {
      const r = await page.goto(BASE + path, { waitUntil: "networkidle" });
      expect(r.status() === 200, `status ${r.status()}`);
      await scrollThrough(page);
      await page.screenshot({ path: `${SHOTS}/desktop-${name}.png`, fullPage: true });
    });
  }
  await step("no browser console / CSP errors on public pages", async () => {
    const bad = consoleErrors.filter((e) => !/Download the React DevTools|HMR|Failed to load resource/i.test(e));
    expect(!bad.length, bad.slice(0, 3).join(" | "));
  });
  await step("shipment journey animates and switches modes", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const sim = page.getByText(/^Shipment journey · /);
    await sim.scrollIntoViewIfNeeded();
    await page.getByRole("tab", { name: "Air freight" }).click();
    await page.getByText("Shipment journey · Air freight · 3 days door to door").waitFor();
    await page.waitForTimeout(5000);
    await page.locator("section", { has: sim }).screenshot({ path: `${SHOTS}/simulation-air.png` });
    await page.getByRole("tab", { name: "Ocean freight" }).click();
    await page.waitForTimeout(7000);
    await page.locator("section", { has: sim }).screenshot({ path: `${SHOTS}/simulation-sea.png` });
  });
  await step("homepage video player plays", async () => {
    await page.goto(BASE + "/videos", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Play video/ }).first().click();
    const v = page.locator("video[controls]").first();
    await v.waitFor();
    await page.waitForFunction(() => { const el = document.querySelector("video[controls]"); return el && el.readyState >= 2; }, null, { timeout: 15000 });
  });
  await step("contact form creates a ticket", async () => {
    await page.goto(BASE + "/contact");
    await page.getByLabel("Full name").fill("Test Visitor");
    await page.getByLabel("Email").fill(`visitor.${stamp}@example.test`);
    await page.getByLabel("Message").fill("I would like information about pallet storage in New Jersey.");
    await page.getByRole("button", { name: "Send message" }).click();
    await page.getByText(/Reference SUP-/).waitFor();
  });
  await step("public quote form validates then submits", async () => {
    await page.goto(BASE + "/quote");
    await page.getByRole("button", { name: "Request quotation" }).click();
    await page.getByText("Please correct the highlighted fields.").waitFor();
    await page.getByLabel("Full name").fill("Dana Buyer");
    await page.getByLabel("Email").fill(custEmail);
    await page.getByLabel("Origin city").fill("Houston");
    await page.getByLabel("Destination city").fill("Rotterdam");
    await page.getByLabel("Destination country").fill("Netherlands");
    await page.getByLabel("Cargo description").fill("12 pallets of industrial pumps, non-hazardous");
    await page.getByLabel("Total weight (lb)").fill("9800");
    await page.getByRole("button", { name: "Request quotation" }).click();
    await page.getByText(/Your reference is QT-/).waitFor();
  });
  await ctx.close();

  const m = await browser.newContext(mobile);
  const mp = await m.newPage();
  for (const [path, name] of [["/", "home"], ["/services/sea-freight", "service"], ["/track", "track"]]) {
    await step(`mobile ${path} renders`, async () => {
      await mp.goto(BASE + path, { waitUntil: "networkidle" });
      await scrollThrough(mp);
      await mp.screenshot({ path: `${SHOTS}/mobile-${name}.png`, fullPage: true });
    });
  }
  await step("mobile menu opens", async () => {
    await mp.goto(BASE + "/");
    await mp.getByRole("button", { name: "Open menu" }).click();
    await mp.getByRole("navigation", { name: "Mobile" }).waitFor();
    await mp.screenshot({ path: `${SHOTS}/mobile-menu.png` });
  });
  await m.close();
}

// ───────────── Customer: register, verify, use portal ─────────────
const cust = await browser.newContext(desktop);
const cp = await cust.newPage();
failPages.customer = () => cp;
await step("customer registration + email verification", async () => {
  await cp.goto(BASE + "/register");
  await cp.getByLabel("Full name").fill("Dana Buyer");
  await cp.getByLabel("Work email").fill(custEmail);
  await cp.getByLabel("Company (optional)").fill("Buyer Industrial LLC");
  await cp.getByLabel("Password").fill(PW);
  await cp.locator('input[name="terms"]').check();
  await cp.getByRole("button", { name: "Create account" }).click();
  await cp.waitForURL(/verify-email/);
  await cp.waitForTimeout(500);
  await cp.goto(lastMailLink("/verify-email/confirm"));
  await cp.waitForURL(/\/portal/);
  await cp.getByText("Welcome, Dana").waitFor();
});
await step("pre-signup quote is linked to the verified account", async () => {
  await cp.goto(BASE + "/portal/quotes");
  await cp.getByText(/QT-/).first().waitFor();
});
await step("customer books a shipment", async () => {
  await cp.goto(BASE + "/portal/bookings/new");
  await cp.getByLabel("Pickup date").fill(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10));
  await cp.getByLabel("Pickup address").fill("4400 Industrial Blvd, Houston, TX 77001");
  await cp.getByLabel("Delivery address").fill("Waalhaven 12, Rotterdam, Netherlands");
  await cp.getByLabel("Cargo description").fill("12 pallets of industrial pumps");
  await cp.getByLabel("Pieces / pallets").fill("12");
  await cp.getByRole("button", { name: "Submit booking" }).click();
  await cp.waitForURL(/bookings\?created=BK-/);
});
await step("customer requests storage + raises a support ticket", async () => {
  await cp.goto(BASE + "/portal/vault/reserve");
  await cp.getByLabel("Type of storage").selectOption("SECURE_CAGE");
  await cp.getByLabel("Start date").fill(new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));
  await cp.getByLabel("Description of goods").fill("Two crates of calibration equipment, approx 48x40x40 in each");
  await cp.getByRole("button", { name: "Submit reservation request" }).click();
  await cp.waitForURL(/vault\?requested=RSV-/);
  await cp.goto(BASE + "/portal/support/new");
  await cp.getByLabel("Subject").fill("Question about my booking");
  await cp.getByLabel("Message").fill("Can the driver call 30 minutes before pickup?");
  await cp.getByRole("button", { name: "Submit request" }).click();
  await cp.waitForURL(/portal\/support\/c/);
});

// ───────────── Staff: MFA enrollment, operations ─────────────
const adminUser = await db.user.create({ data: { email: adminEmail, name: "E2E Admin", role: "SUPER_ADMIN", emailVerifiedAt: new Date(), passwordHash: await hash(PW), employee: { create: { title: "Test" } } } });
const adm = await browser.newContext(desktop);
const ap = await adm.newPage();
failPages.admin = () => ap;
let secret = "";
await step("staff without MFA is forced to enroll", async () => {
  await ap.goto(BASE + "/login");
  await ap.getByLabel("Email").fill(adminEmail);
  await ap.getByLabel("Password").fill(PW);
  await ap.getByRole("button", { name: "Sign in" }).click();
  await ap.waitForURL(/account\/security\?required=1/);
  await ap.getByRole("button", { name: "Set up" }).click();
  await ap.locator("code").waitFor();
  secret = (await ap.locator("code").innerText()).replace(/\s/g, "");
  await ap.getByLabel("Code from your app").fill(otplib.authenticator.generate(secret));
  await ap.getByRole("button", { name: "Turn on" }).click();
  await ap.getByText("Two-step verification is on").waitFor();
  await ap.screenshot({ path: `${SHOTS}/admin-mfa-recovery.png` });
});
await step("staff login requires TOTP", async () => {
  await ap.context().clearCookies();
  await ap.goto(BASE + "/login");
  await ap.getByLabel("Email").fill(adminEmail);
  await ap.getByLabel("Password").fill(PW);
  await ap.getByRole("button", { name: "Sign in" }).click();
  await ap.waitForURL(/login\/mfa/);
  await ap.getByLabel("Authentication code").fill("000000");
  await ap.getByRole("button", { name: "Verify" }).click();
  await ap.getByText("That code is not valid").waitFor();
  await ap.getByLabel("Authentication code").fill(otplib.authenticator.generate(secret));
  await ap.getByRole("button", { name: "Verify" }).click();
  await ap.waitForURL(/\/admin$/);
});
await step("admin responds to quotation", async () => {
  await ap.goto(BASE + "/admin/quotes");
  await ap.getByRole("link", { name: /QT-/ }).first().click();
  await ap.getByLabel("Quoted amount (USD)").fill("6,450.00");
  await ap.getByLabel("Valid until").fill(new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10));
  await ap.getByLabel(/Note to customer/).fill("Includes origin pickup, ocean freight Houston–Rotterdam, destination terminal handling. Excludes duties.");
  await ap.getByRole("button", { name: "Send quotation" }).click();
  await ap.getByText("Quotation updated.").waitFor();
});
await step("customer accepts the quotation (stays ACCEPTED, opens booking form)", async () => {
  await cp.goto(BASE + "/portal/quotes");
  await cp.getByRole("button", { name: "Accept & book" }).first().click();
  await cp.waitForURL(/\/portal\/bookings\/new\?quote=/);
  const id = new URL(cp.url()).searchParams.get("quote");
  const q = await db.quotation.findUnique({ where: { id } });
  expect(q?.status === "ACCEPTED", `quote status is ${q?.status}, expected ACCEPTED`);
});
let trackingRef = "";
await step("admin confirms booking → shipment with tracking reference", async () => {
  await ap.goto(BASE + "/admin/bookings");
  await ap.getByRole("link", { name: "Confirm", exact: true }).first().click();
  await ap.getByLabel("Origin city").fill("Houston");
  await ap.getByLabel("Destination city").fill("Rotterdam");
  await ap.getByLabel("Destination country").fill("Netherlands");
  await ap.getByLabel("Estimated delivery").fill(new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10));
  await ap.getByRole("button", { name: /Create shipment/ }).click();
  await ap.waitForURL(/admin\/shipments\/c/);
  trackingRef = (await ap.locator("h1").innerText()).trim();
  expect(/^CS[A-Z0-9]{10}$/.test(trackingRef), `bad ref ${trackingRef}`);
});
await step("admin records milestones (future dates rejected)", async () => {
  const add = async (status, location, desc, when) => {
    await ap.getByLabel("New status").selectOption(status);
    await ap.getByLabel("Location").fill(location);
    await ap.getByLabel(/Details shown/).fill(desc);
    if (when) await ap.getByLabel(/Occurred at/).fill(when);
    await ap.getByRole("button", { name: "Record milestone" }).click();
  };
  const future = new Date(Date.now() + 3 * 864e5); future.setMinutes(future.getMinutes() - future.getTimezoneOffset());
  await add("DELIVERED", "Rotterdam", "test", future.toISOString().slice(0, 16));
  await ap.getByText("Milestones cannot be in the future").waitFor();
  await add("CARGO_COLLECTED", "Houston, TX", "12 pallets collected; seal no. recorded.");
  await ap.getByText(/Milestone “Cargo Collected” recorded/).waitFor();
  await add("IN_TRANSIT", "Port of Houston, TX", "Container loaded on vessel; departed.");
  await ap.getByText(/Milestone “In Transit” recorded/).waitFor();
  await ap.screenshot({ path: `${SHOTS}/admin-shipment.png`, fullPage: true });
});
await step("admin uploads a document (type validated by content)", async () => {
  writeFileSync("/tmp/e2e-fake.pdf", "this is not a pdf");
  await ap.getByLabel("Title").fill("Fake");
  await ap.locator('input[name="file"]').setInputFiles("/tmp/e2e-fake.pdf");
  await ap.getByRole("button", { name: "Upload" }).click();
  await ap.getByText("File type not allowed.").waitFor();
  writeFileSync("/tmp/e2e-bol.pdf", "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
  await ap.getByLabel("Title").fill("Bill of lading");
  await ap.locator('input[name="file"]').setInputFiles("/tmp/e2e-bol.pdf");
  await ap.getByRole("button", { name: "Upload" }).click();
  await ap.getByText("Document uploaded.").waitFor();
});
await step("admin creates and issues an invoice", async () => {
  await ap.getByRole("link", { name: "Create invoice" }).click();
  await ap.getByLabel("Line 1 description").fill("Ocean freight Houston–Rotterdam, 1x40HC");
  await ap.getByLabel("Line 1 unit price").fill("5200");
  await ap.getByLabel("Line 2 description").fill("Origin pickup and drayage");
  await ap.getByLabel("Line 2 unit price").fill("1250");
  await ap.getByRole("button", { name: "Create draft invoice" }).click();
  await ap.waitForURL(/admin\/invoices\/c/);
  await ap.getByRole("button", { name: "Issue to customer" }).click();
  await ap.getByText("$6,450.00").first().waitFor();
});
await step("vault: location, reservation approval, intake", async () => {
  await ap.goto(BASE + "/admin/vault");
  await ap.getByLabel("Code").fill(`TX1-CAGE-${String(stamp).slice(-3)}`);
  await ap.getByLabel("Name").fill("Secure cage 1");
  await ap.getByLabel("Facility").fill("Houston facility");
  await ap.getByLabel("Type").selectOption("SECURE_CAGE");
  await ap.getByRole("button", { name: "Save location" }).click();
  await ap.getByText(/Location .* saved/).waitFor();
  await ap.goto(BASE + "/admin/vault/reservations");
  await ap.locator('select[name="locationId"]').first().selectOption({ index: 1 });
  await ap.getByRole("button", { name: "Approved" }).first().click();
  await ap.goto(BASE + "/admin/vault");
  const custVal = await ap.locator('select[name="customerId"] option', { hasText: "Buyer Industrial" }).first().getAttribute("value");
  await ap.getByLabel("Customer").selectOption(custVal);
  await ap.getByLabel("Location").selectOption({ index: 1 });
  await ap.getByLabel("Description").fill("Crate A — calibration equipment");
  await ap.getByLabel("Category").fill("Equipment");
  await ap.getByRole("button", { name: "Record intake" }).click();
  await ap.getByText(/VLT-.* added/).waitFor();
});
await step("admin replies to support ticket", async () => {
  await ap.goto(BASE + "/admin/support");
  await ap.getByRole("link", { name: /SUP-/ }).first().click();
  await ap.getByLabel("Reply").fill("Yes — the driver will call ahead.");
  await ap.getByRole("button", { name: "Send" }).click();
  await ap.getByText("Yes — the driver will call ahead.").waitFor();
});
await step("admin replaces a site image; website shows it; reset restores the default", async () => {
  await ap.goto(BASE + "/admin/media");
  const card = ap.locator("div.bg-white", { hasText: "Contact — header" }).last();
  await card.locator('input[type="file"]').setInputFiles("public/media/img/terminal.jpg");
  await card.getByRole("button", { name: "Replace" }).click();
  await card.getByText("Image updated on the website.").waitFor();
  const pub = await browser.newContext(desktop);
  const pp = await pub.newPage();
  await pp.goto(BASE + "/contact");
  const src = await pp.locator("section img").first().getAttribute("src");
  expect(src?.startsWith("/api/media/"), `contact hero not replaced: ${src}`);
  const r = await pp.request.get(BASE + src);
  expect(r.status() === 200 && (r.headers()["content-type"] ?? "").startsWith("image/"), `uploaded image not served: ${r.status()}`);
  await ap.goto(BASE + "/admin/media");
  await ap.locator("div.bg-white", { hasText: "Contact — header" }).last().getByRole("button", { name: "Use default" }).click();
  await ap.locator("div.bg-white", { hasText: "Contact — header" }).last().getByText("Licensed stock photo (default)").waitFor();
  await pp.goto(BASE + "/contact");
  expect((await pp.locator("section img").first().getAttribute("src"))?.includes("port-industrial"), "default image not restored");
  await pub.close();
});
await step("analytics, security log integrity, audit log, CSV export", async () => {
  await ap.goto(BASE + "/admin");
  await ap.screenshot({ path: `${SHOTS}/admin-overview.png`, fullPage: true });
  await ap.goto(BASE + "/admin/security?verify=1");
  await ap.getByText(/Integrity verified/).waitFor();
  await ap.screenshot({ path: `${SHOTS}/admin-security.png`, fullPage: true });
  await ap.goto(BASE + "/admin/audit?verify=1");
  await ap.getByText(/Integrity verified/).waitFor();
  const r = await ap.request.get(BASE + "/api/admin/export?type=shipments");
  expect(r.status() === 200 && (await r.text()).includes(trackingRef), "export missing shipment");
});

// ───────────── Customer sees real data ─────────────
await step("customer sees milestones, document, invoice; public tracking works", async () => {
  await cp.goto(BASE + `/portal/shipments/${trackingRef}`);
  await cp.getByText("Container loaded on vessel; departed.").waitFor();
  await cp.getByRole("link", { name: "Download" }).first().waitFor();
  const dl = await cp.request.get(BASE + (await cp.getByRole("link", { name: "Download" }).first().getAttribute("href")));
  expect(dl.status() === 200 && (await dl.text()).startsWith("%PDF"), "document download failed");
  await cp.screenshot({ path: `${SHOTS}/portal-shipment.png`, fullPage: true });
  await cp.goto(BASE + "/portal/invoices");
  await cp.getByRole("link", { name: "View & pay" }).first().click();
  await cp.getByText("$6,450.00").first().waitFor();
  await cp.goto(BASE + "/portal/vault");
  await cp.getByText("Crate A — calibration equipment").waitFor();
  await cp.screenshot({ path: `${SHOTS}/portal-vault.png`, fullPage: true });
  const anon = await browser.newContext(desktop);
  const p = await anon.newPage();
  await p.goto(BASE + `/track?ref=${trackingRef}`);
  await p.getByText("In Transit").first().waitFor();
  expect(!(await p.content()).includes("industrial pumps"), "public tracking leaked cargo description");
  await p.screenshot({ path: `${SHOTS}/public-tracking.png`, fullPage: true });
  await anon.close();
});

// ───────────── Every page renders ─────────────
const BROKEN = /Something went wrong on our side|This page has left the terminal|Application error|Unhandled Runtime Error/;
async function crawl(page, paths, label) {
  const problems = [];
  const errs = [];
  const onErr = (e) => errs.push(e.message);
  page.on("pageerror", onErr);
  for (const path of paths) {
    const r = await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
    const body = await page.locator("body").innerText();
    if (!r || r.status() >= 400 || BROKEN.test(body)) problems.push(`${path} → ${r?.status()}`);
    else if (!new URL(page.url()).pathname.startsWith(path.split("?")[0])) problems.push(`${path} redirected to ${page.url()}`);
  }
  page.off("pageerror", onErr);
  expect(!problems.length && !errs.length, `${label}: ${[...problems, ...errs].join("; ")}`);
}
await step("every admin page renders for a Super Administrator", async () => {
  const [sh, cu, inv, qt, tk] = await Promise.all([db.shipment.findFirst(), db.customer.findFirst(), db.invoice.findFirst(), db.quotation.findFirst(), db.supportTicket.findFirst()]);
  await crawl(ap, [
    "/admin", "/admin/shipments", "/admin/shipments/new", `/admin/shipments/${sh.id}`, "/admin/bookings", "/admin/quotes", `/admin/quotes/${qt.id}`,
    "/admin/customers", `/admin/customers/${cu.id}`, "/admin/vault", "/admin/vault/reservations", "/admin/vault/access",
    "/admin/invoices", "/admin/invoices/new", `/admin/invoices/${inv.id}`, "/admin/reports", "/admin/support", `/admin/support/${tk.id}`,
    "/admin/content", "/admin/media", "/admin/announcements", "/admin/employees", "/admin/security", "/admin/security/report",
    "/admin/audit", "/admin/notifications", "/account/security",
  ], "admin");
});
await step("every portal page renders for a customer", async () => {
  const sh = await db.shipment.findFirst({ where: { customer: { user: { email: custEmail } } } });
  const inv = await db.invoice.findFirst({ where: { customerId: sh.customerId, status: { not: "DRAFT" } } });
  const tk = await db.supportTicket.findFirst({ where: { customerId: sh.customerId } });
  await crawl(cp, [
    "/portal", "/portal/shipments", `/portal/shipments/${sh.trackingRef}`, "/portal/bookings", "/portal/bookings/new", "/portal/quotes",
    "/portal/invoices", `/portal/invoices/${inv.id}`, "/portal/documents", "/portal/vault", "/portal/vault/reserve", "/portal/vault/access",
    "/portal/support", "/portal/support/new", `/portal/support/${tk.id}`, "/portal/notifications", "/portal/profile", "/account/security",
  ], "portal");
});
await step("company phone and email appear on the contact page and footer", async () => {
  const ctx = await browser.newContext(desktop);
  const p = await ctx.newPage();
  await p.goto(BASE + "/contact");
  const main = await p.locator("main").innerText(), foot = await p.locator("footer").innerText();
  for (const s of ["+44 7436 739009", "info@crownstonevaultlogistics.com"]) expect(main.includes(s) && foot.includes(s), `${s} missing`);
  expect(await p.locator('a[href="tel:+447436739009"]').count() >= 2, "phone is not a tap-to-call link");
  expect(await p.locator('a[href="mailto:info@crownstonevaultlogistics.com"]').count() >= 2, "email is not a mailto link");
  await ctx.close();
});
await step("unknown addresses show the branded 404 page", async () => {
  const r = await cp.goto(BASE + "/no-such-page-" + stamp);
  expect(r.status() === 404, `status ${r.status()}`);
  await cp.getByText("This page has left the terminal.").waitFor();
});
await step("a Finance Officer is limited to finance areas", async () => {
  const email = `e2e.finance.${stamp}@example.test`;
  await db.user.create({ data: { email, name: "E2E Finance", role: "FINANCE_OFFICER", emailVerifiedAt: new Date(), passwordHash: await hash(PW), employee: { create: { title: "Finance" } } } });
  const ctx = await browser.newContext(desktop);
  const fp = await ctx.newPage();
  await fp.goto(BASE + "/login");
  await fp.getByLabel("Email").fill(email);
  await fp.getByLabel("Password").fill(PW);
  await fp.getByRole("button", { name: "Sign in" }).click();
  await fp.waitForURL(/account\/security\?required=1/);
  await fp.getByRole("button", { name: "Set up" }).click();
  await fp.locator("code").waitFor();
  const sec = (await fp.locator("code").innerText()).replace(/\s/g, "");
  await fp.getByLabel("Code from your app").fill(otplib.authenticator.generate(sec));
  await fp.getByRole("button", { name: "Turn on" }).click();
  await fp.getByText("Two-step verification is on").waitFor();
  await fp.goto(BASE + "/admin/invoices");
  await fp.getByRole("heading", { level: 1 }).waitFor();
  expect(new URL(fp.url()).pathname === "/admin/invoices", "finance officer could not open invoices");
  const nav = await fp.getByRole("navigation", { name: "Administration" }).innerText();
  expect(!/Security events|Employees|Audit log|Vault inventory/.test(nav), "restricted links visible in finance menu");
  for (const path of ["/admin/security", "/admin/employees", "/admin/audit", "/admin/vault", "/admin/content"]) {
    await fp.goto(BASE + path);
    expect(fp.url().includes("/admin?denied=1"), `${path} was not blocked (${fp.url()})`);
  }
  const blocked = await db.securityEvent.count({ where: { type: "FORBIDDEN_ACCESS", email } });
  expect(blocked >= 5, `expected 5 FORBIDDEN_ACCESS events, got ${blocked}`);
  await ctx.close();
});

// ───────────── Isolation & abuse protections ─────────────
await step("another customer cannot see this customer's shipment or document", async () => {
  const other = await db.user.create({ data: { email: cust2Email, name: "Other Co", emailVerifiedAt: new Date(), passwordHash: await hash(PW), customer: { create: { accountNumber: `CTEST${String(stamp).slice(-4)}` } } } });
  const o = await browser.newContext(desktop);
  const op = await o.newPage();
  await op.goto(BASE + "/login");
  await op.getByLabel("Email").fill(cust2Email);
  await op.getByLabel("Password").fill(PW);
  await op.getByRole("button", { name: "Sign in" }).click();
  await op.waitForURL(/\/portal/);
  const r = await op.goto(BASE + `/portal/shipments/${trackingRef}`);
  expect(r.status() === 404, `expected 404, got ${r.status()}`);
  const doc = await db.document.findFirst({ where: { shipment: { trackingRef } } });
  const d = await op.request.get(BASE + `/api/documents/${doc.id}`, { maxRedirects: 0 });
  expect(d.status() === 404, `doc expected 404, got ${d.status()}`);
  const adminPage = await op.goto(BASE + "/admin");
  expect(op.url().includes("/portal"), "customer reached admin");
  await o.close();
  void other; void adminPage;
});
await step("5 bad passwords lock the account and raise a HIGH security event", async () => {
  const x = await browser.newContext(desktop);
  const xp = await x.newPage();
  for (let i = 0; i < 5; i++) {
    await xp.goto(BASE + "/login");
    await xp.getByLabel("Email").fill(cust2Email);
    await xp.getByLabel("Password").fill("wrong-password-" + i);
    await xp.getByRole("button", { name: "Sign in" }).click();
    await xp.getByText(/Incorrect email or password|temporarily locked/).waitFor();
  }
  await xp.goto(BASE + "/login");
  await xp.getByLabel("Email").fill(cust2Email);
  await xp.getByLabel("Password").fill(PW);
  await xp.getByRole("button", { name: "Sign in" }).click();
  await xp.getByText(/temporarily locked/).waitFor();
  const ev = await db.securityEvent.findFirst({ where: { type: "ACCOUNT_LOCKED", email: cust2Email } });
  expect(ev && ev.severity === "HIGH", "no ACCOUNT_LOCKED event");
  await x.close();
});
await step("audit and security logs reject UPDATE/DELETE at the database", async () => {
  let blocked = 0;
  for (const sql of [`UPDATE "AuditLog" SET action='x'`, `DELETE FROM "SecurityEvent"`, `TRUNCATE "AuditLog"`]) {
    try { await db.$executeRawUnsafe(sql); } catch { blocked++; }
  }
  expect(blocked === 3, `only ${blocked}/3 blocked`);
});
await step("credential-stuffing from one IP raises an alert and blocks sign-in from it", async () => {
  // In development (TRUSTED_PROXY_HOPS=0) the server reads X-Forwarded-For, which lets the test act as a distinct IP.
  const fakeIp = `198.51.100.${stamp % 250}`;
  const ctx = await browser.newContext({ ...desktop, extraHTTPHeaders: { "X-Forwarded-For": fakeIp } });
  const p = await ctx.newPage();
  for (let i = 0; i < 5; i++) {
    await p.goto(BASE + "/login");
    await p.getByLabel("Email").fill(`stuffing${i}-${stamp}@example.com`);
    await p.getByLabel("Password").fill("not-the-password-1");
    await p.getByRole("button", { name: "Sign in" }).click();
    await p.getByText(/incorrect|not valid|try again/i).first().waitFor();
  }
  const ev = await db.securityEvent.findFirst({ where: { type: "SUSPICIOUS_IP_ACTIVITY", ip: fakeIp } });
  expect(ev?.severity === "HIGH", "no SUSPICIOUS_IP_ACTIVITY event");
  await p.goto(BASE + "/login");
  await p.getByLabel("Email").fill(custEmail);
  await p.getByLabel("Password").fill(PW);
  await p.getByRole("button", { name: "Sign in" }).click();
  await p.getByText("Please try again in 30 minutes.").waitFor();
  await ctx.close();
});
await step("cross-origin POST is rejected (CSRF)", async () => {
  const r = await fetch(BASE + "/api/health", { method: "POST", headers: { Origin: "https://evil.example" } });
  expect(r.status === 403, `got ${r.status}`);
});

await browser.close();
await db.$disconnect();
void adminUser;
const failed = results.filter((r) => r[0] === "FAIL");
writeFileSync(`${SHOTS}/results.json`, JSON.stringify(results, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
