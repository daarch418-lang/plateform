/**
 * Seed: reference data only.
 *  - Roles & permissions (synced from src/lib/rbac.ts)
 *  - Corporate video library entries for the licensed stock footage in /public/media/video
 * It deliberately creates NO customers, shipments, tracking events, invoices or testimonials.
 */
import { PrismaClient, type VideoPlacement } from "@prisma/client";
import { PERMISSIONS, ROLES } from "../src/lib/rbac";

const db = new PrismaClient();

const VIDEOS: { title: string; description: string; placement: VideoPlacement; file: string; credit: string; sortOrder: number }[] = [
  { title: "Inside a working container port", description: "Stacks, straddle carriers and quay cranes — where ocean freight is loaded and discharged.", placement: "HOME_INTRO", file: "port-containers", credit: "Stock footage via Pexels (Pexels License)", sortOrder: 0 },
  { title: "Gantry cranes at work", description: "Ship-to-shore cranes lifting containers between vessel and terminal.", placement: "PORT", file: "gantry-crane", credit: "Stock footage via Pexels (Pexels License)", sortOrder: 0 },
  { title: "Loading for the road leg", description: "Palletised cargo loaded onto a trailer for onward delivery.", placement: "OPERATIONS", file: "forklift-loading", credit: "Stock footage via Pexels (Pexels License)", sortOrder: 0 },
  { title: "Distribution and warehousing", description: "Trucks at a distribution warehouse — where cargo is received, stored and released.", placement: "WAREHOUSE", file: "warehouse-aerial", credit: "Stock footage via Pexels (Pexels License)", sortOrder: 0 },
  { title: "On the highway", description: "Linehaul trucking moving freight between hubs.", placement: "OPERATIONS", file: "highway-aerial", credit: "Stock footage via Pexels (Pexels License)", sortOrder: 1 },
];

async function main() {
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { key }, create: { key, description }, update: { description } });
  }
  for (const [key, r] of Object.entries(ROLES)) {
    await db.role.upsert({ where: { key: key as never }, create: { key: key as never, name: r.name, description: r.description }, update: { name: r.name, description: r.description } });
    await db.rolePermission.deleteMany({ where: { roleKey: key as never } });
    if (r.permissions.length) await db.rolePermission.createMany({ data: r.permissions.map((p) => ({ roleKey: key as never, permissionKey: p })) });
  }
  for (const v of VIDEOS) {
    const src = `/media/video/${v.file}.mp4`;
    if (await db.video.findFirst({ where: { src } })) continue;
    await db.video.create({ data: { title: v.title, description: v.description, placement: v.placement, src, poster: `/media/poster/${v.file}.jpg`, credit: v.credit, sortOrder: v.sortOrder, isPublic: true, published: true } });
  }
  console.log("Seeded roles, permissions and video library.");
}

main().finally(() => db.$disconnect());
