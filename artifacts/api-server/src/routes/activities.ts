import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, activitiesTable, usersTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import type { Request } from "express";

const router: IRouter = Router();

async function getUserMap() {
  const users = await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, avatarUrl: usersTable.avatarUrl, createdAt: usersTable.createdAt }).from(usersTable);
  return new Map(users.map(u => [u.id, u]));
}

router.get("/activities/recent", requireAuth, async (req, res): Promise<void> => {
  const limit = Math.min(100, parseInt((req.query.limit as string) ?? "20", 10));
  const rows = await db.select().from(activitiesTable).orderBy(desc(activitiesTable.createdAt)).limit(limit);
  const userMap = await getUserMap();
  const activities = rows.map(a => ({
    ...a,
    user: a.userId ? userMap.get(a.userId) ?? null : null,
    metadata: a.metadata ?? {},
  }));
  res.json(activities);
});

router.post("/activities", requireAuth, async (req, res): Promise<void> => {
  const { type, description, customerId, leadId, metadata } = req.body;
  if (!type || !description) {
    res.status(400).json({ error: "type and description are required" });
    return;
  }
  const { userId } = (req as Request & { user: JwtPayload }).user;
  const [activity] = await db.insert(activitiesTable).values({
    type, description,
    customerId: customerId ?? null,
    leadId: leadId ?? null,
    userId,
    metadata: metadata ?? null,
  }).returning();
  const userMap = await getUserMap();
  res.status(201).json({
    ...activity,
    user: activity.userId ? userMap.get(activity.userId) ?? null : null,
    metadata: activity.metadata ?? {},
  });
});

export default router;
