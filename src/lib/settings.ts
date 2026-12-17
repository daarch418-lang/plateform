import "server-only";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/netlify-db";
import { cache } from "react";
import { z } from "zod";
import { companySettings } from "../../db/schema";
import { db, usesManagedDatabase } from "./db";

/**
 * All public company facts live here and are edited in Admin → Website content.
 * Defaults contain only the company's published email and phone — NO address, registration numbers,
 * statistics or credentials: the site hides any field that has not been filled in with real data.
 */
export const profileSchema = z.object({
  brandName: z.string().min(2).max(60),
  legalName: z.string().max(120).default(""),
  tagline: z.string().max(120).default(""),
  email: z.string().max(120).default(""),
  supportEmail: z.string().max(120).default(""),
  phone: z.string().max(40).default(""),
  supportPhone: z.string().max(40).default(""),
  addressLine1: z.string().max(120).default(""),
  addressLine2: z.string().max(120).default(""),
  city: z.string().max(80).default(""),
  state: z.string().max(40).default(""),
  postalCode: z.string().max(20).default(""),
  country: z.string().max(60).default("United States"),
  hours: z.string().max(200).default(""),
  mapLat: z.string().max(20).default(""),
  mapLon: z.string().max(20).default(""),
  // US carrier/forwarder identifiers — only shown when entered and verifiable.
  usdotNumber: z.string().max(20).default(""),
  mcNumber: z.string().max(20).default(""),
  fmcOtiNumber: z.string().max(20).default(""),
  linkedin: z.string().max(200).default(""),
  instagram: z.string().max(200).default(""),
  x: z.string().max(200).default(""),
});
export type Profile = z.infer<typeof profileSchema>;

export const aboutSchema = z.object({
  background: z.string().max(4000).default(""),
  mission: z.string().max(1000).default(""),
  vision: z.string().max(1000).default(""),
  philosophy: z.string().max(2000).default(""),
  securityCommitments: z.string().max(3000).default(""),
  capabilities: z.array(z.string().max(200)).default([]),
  history: z.array(z.object({ year: z.string().max(10), text: z.string().max(400) })).default([]),
  coverage: z.array(z.object({ region: z.string().max(60), lanes: z.string().max(300) })).default([]),
  /** Company key figures shown on the homepage, entered by staff and verifiable (e.g. "2,400 | Shipments handled in 2026"). */
  figures: z.array(z.object({ value: z.string().max(16), label: z.string().max(80) })).max(2).default([]),
  team: z.array(z.object({ name: z.string().max(80), title: z.string().max(80), bio: z.string().max(600).default(""), photo: z.string().max(300).default("") })).default([]),
});
export type About = z.infer<typeof aboutSchema>;

const DEFAULT_PROFILE: Profile = profileSchema.parse({
  brandName: "Crownstone Vault & Logistics",
  tagline: "Global Logistics. Secure Storage. Trusted Delivery.",
  email: "info@crownstonevaultlogistics.com",
  phone: "+44 7436 739009",
});

const DEFAULT_ABOUT: About = aboutSchema.parse({
  mission: "To move and safeguard our clients' goods with precision, transparency and care — from first collection to final delivery.",
  vision: "A logistics partner clients can see into: every milestone recorded, every document available, every item accounted for.",
  philosophy: "We plan each shipment around the cargo, not the other way round. Clear quotations, named contacts, and status updates that reflect what has actually happened.",
  capabilities: [
    "Ocean freight — full container (FCL) and less-than-container (LCL)",
    "Air freight — general and time-critical cargo",
    "Road transportation — full truckload and LTL",
    "Customs coordination and documentation",
    "Secure storage, inventory management and controlled access",
  ],
  coverage: [
    { region: "North America", lanes: "Domestic US full truckload and LTL, cross-border Canada and Mexico" },
    { region: "Asia-Pacific", lanes: "Trans-Pacific ocean and air freight to and from US West Coast gateways" },
    { region: "Europe", lanes: "Trans-Atlantic ocean and air freight via US East Coast gateways" },
    { region: "Latin America", lanes: "Ocean and air freight via Gulf and Florida gateways" },
    { region: "Middle East & Africa", lanes: "Ocean and air freight, quoted per shipment" },
  ],
});

const createManagedDb = () => drizzle();
let managedDb: ReturnType<typeof createManagedDb> | undefined;

async function readSetting(key: string) {
  if (!usesManagedDatabase) return db.companySetting.findUnique({ where: { key }, select: { value: true } });

  const connection = managedDb ??= createManagedDb();
  const [row] = await connection.select({ value: companySettings.value })
    .from(companySettings).where(eq(companySettings.key, key)).limit(1);
  return row;
}

async function load<S extends z.ZodTypeAny>(key: string, schema: S, fallback: z.infer<S>): Promise<z.infer<S>> {
  const row = await readSetting(key).catch(() => null);
  if (!row) return fallback;
  const parsed = schema.safeParse(row.value);
  return parsed.success ? parsed.data : fallback;
}

export const getProfile = cache(() => load("profile", profileSchema, DEFAULT_PROFILE));
export const getAbout = cache(() => load("about", aboutSchema, DEFAULT_ABOUT));

export function fullAddress(p: Profile) {
  return [p.addressLine1, p.addressLine2, [p.city, p.state, p.postalCode].filter(Boolean).join(", "), p.country]
    .filter((s) => s && s.trim())
    .join(" · ");
}

export const hasAddress = (p: Profile) => !!(p.addressLine1 && p.city);
