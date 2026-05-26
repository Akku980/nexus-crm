import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { customersTable } from "./customers";

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  company: text("company"),
  email: text("email").notNull(),
  phone: text("phone"),
  stage: text("stage").notNull().default("new"),
  source: text("source"),
  score: integer("score").notNull().default(50),
  scoreLabel: text("score_label").notNull().default("warm"),
  value: numeric("value", { precision: 12, scale: 2 }),
  notes: text("notes"),
  priority: text("priority").notNull().default("medium"),
  tags: text("tags").array().notNull().default([]),
  assignedToId: integer("assigned_to_id").references(() => usersTable.id),
  customerId: integer("customer_id").references(() => customersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
