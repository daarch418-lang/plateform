import "server-only";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { SERVICES } from "@/lib/content";

const IMG = "/media/img";

/** Every replaceable photograph on the public site, with its licensed stock default. */
export const IMAGE_SLOTS: Record<string, { label: string; default: string }> = {
  "home.hero": { label: "Homepage hero (shown while the hero video loads, and on slow connections)", default: `${IMG}/port-cranes.jpg` },
  "home.heroPanel": { label: "Homepage hero — small panel image", default: `${IMG}/containers-overhead.jpg` },
  "home.introLarge": { label: "Homepage introduction — large image", default: `${IMG}/truck-highway.jpg` },
  "home.introSmall": { label: "Homepage introduction — small image", default: `${IMG}/ship-port.jpg` },
  "home.vaultCard": { label: "Homepage service card — vault", default: `${IMG}/warehouse-forklift.jpg` },
  "home.vault": { label: "Homepage vault section", default: `${IMG}/vault-boxes.jpg` },
  "about.hero": { label: "About — header", default: `${IMG}/port-ship-cranes.jpg` },
  "about.feature": { label: "About — capabilities image", default: `${IMG}/warehouse-aisle.jpg` },
  "services.hero": { label: "Services — header", default: `${IMG}/ship-sea.jpg` },
  "vault.hero": { label: "Secure Vault — header", default: `${IMG}/vault-boxes.jpg` },
  "vault.feature": { label: "Secure Vault — image shown when no warehouse video is published", default: `${IMG}/warehouse-forklift.jpg` },
  "contact.hero": { label: "Contact — header", default: `${IMG}/port-industrial.jpg` },
  "quote.hero": { label: "Get a quote — header", default: `${IMG}/ship-colorful.jpg` },
  "auth.side": { label: "Sign-in and registration pages", default: `${IMG}/terminal.jpg` },
  ...Object.fromEntries(SERVICES.map((s) => [`service.${s.slug}`, { label: `Service — ${s.title}`, default: s.image }])),
};

const overridesSchema = z.record(z.string(), z.string().max(300));

export const getSiteImages = cache(async (): Promise<Record<string, string>> => {
  const row = await db.companySetting.findUnique({ where: { key: "siteImages" } }).catch(() => null);
  const parsed = overridesSchema.safeParse(row?.value ?? {});
  const overrides = parsed.success ? parsed.data : {};
  return Object.fromEntries(Object.entries(IMAGE_SLOTS).map(([k, v]) => [k, overrides[k] || v.default]));
});

/** Uploaded images are served through a signed redirect, so the Next image optimiser is bypassed for them. */
export const isUploaded = (src: string) => src.startsWith("/api/");
