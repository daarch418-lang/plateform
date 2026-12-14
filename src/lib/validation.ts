import { z } from "zod";

const str = (max: number) => z.string().trim().max(max);
const req = (max: number, msg = "Required") => z.string().trim().min(1, msg).max(max);
const optDate = z.string().trim().optional().transform((v) => (v ? new Date(v) : undefined)).refine((d) => !d || !isNaN(d.getTime()), "Invalid date");
const optNum = z.string().trim().optional().transform((v) => (v ? Number(v) : undefined)).refine((n) => n === undefined || (isFinite(n) && n >= 0), "Must be a positive number");

// Friendly default messages (zod 4's built-in texts are developer-oriented).
z.config({
  customError: (iss) => {
    if (iss.input === undefined || iss.input === null || iss.input === "") return "Required";
    if (iss.code === "invalid_value") return "Choose one of the listed options";
    if (iss.code === "invalid_type") return "Enter a valid value";
    return undefined;
  },
});

export const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);

export const contactSchema = z.object({
  name: req(100), email, phone: str(40).optional(), company: str(120).optional(),
  topic: z.enum(["Shipping enquiry", "Vault & storage", "Existing shipment", "Billing", "Other"]),
  message: req(4000).min(10, "Please give a little more detail"),
});

export const METHODS = ["SEA", "AIR", "ROAD", "EXPRESS"] as const;

export const quoteSchema = z.object({
  contactName: req(100), contactEmail: email, contactPhone: str(40).optional(), companyName: str(120).optional(),
  method: z.enum(METHODS), serviceSlug: str(60).optional(),
  originCity: req(100), originCountry: req(60), destinationCity: req(100), destinationCountry: req(60),
  cargoDescription: req(2000), weightLbs: optNum, dimensions: str(200).optional(), readyDate: optDate,
});

export const bookingSchema = z.object({
  method: z.enum(METHODS), originAddress: req(300), destinationAddress: req(300),
  pickupDate: z.string().min(1, "Required").transform((v) => new Date(v)).refine((d) => !isNaN(d.getTime()), "Invalid date"),
  cargoDescription: req(2000), pieces: z.coerce.number().int().min(1).max(100000), weightLbs: optNum, notes: str(2000).optional(), quotationId: str(40).optional(),
});

export const trackingRefSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{6,24}$/, "Enter a valid tracking reference");

export function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[i.path.join(".")] ??= i.message;
  return out;
}

/** FormData → plain object with empty strings removed (so optional() works). */
export function formObject(fd: FormData) {
  const o: Record<string, string> = {};
  fd.forEach((v, k) => { if (typeof v === "string" && v.trim() !== "" && !k.startsWith("$")) o[k] = v; });
  return o;
}
