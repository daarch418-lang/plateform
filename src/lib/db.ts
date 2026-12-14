import "server-only";
import { getConnectionString, MissingDatabaseConnectionError } from "@netlify/database";
import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

function managedConnectionString() {
  if (process.env.DATABASE_URL?.trim()) return undefined;
  try {
    return getConnectionString();
  } catch (error) {
    if (error instanceof MissingDatabaseConnectionError) return undefined;
    throw error;
  }
}

const managedUrl = managedConnectionString();
export const usesManagedDatabase = Boolean(managedUrl);

export const db = g.prisma ?? new PrismaClient({
  ...(managedUrl && { datasourceUrl: managedUrl }),
  log: process.env.NODE_ENV === "production" ? ["error"] : ["warn", "error"],
});

if (process.env.NODE_ENV !== "production") g.prisma = db;
