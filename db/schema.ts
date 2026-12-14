import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const companySettings = pgTable("CompanySetting", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedById: text("updatedById"),
  updatedAt: timestamp("updatedAt", { precision: 3 }).notNull(),
});
