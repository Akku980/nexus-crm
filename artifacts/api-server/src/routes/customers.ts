import { Router, type IRouter } from "express";
import { eq, like, and, desc, sql } from "drizzle-orm";
import { db, customersTable, usersTable, activitiesTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/customers", requireAuth, async (req, res): Promise<void> => {
  const { search, status, industry, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (search) conditions.push(like(customersTable.name, `%${search}%`));
  if (status) conditions.push(eq(customersTable.status, status));
  if (industry) conditions.push(eq(customersTable.industry, industry));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(customersTable).where(where);
  const rows = await db.select().from(customersTable).where(where).orderBy(desc(customersTable.createdAt)).limit(limitNum).offset(offset);

  const assignedIds = rows.map(r => r.assignedToId).filter((id): id is number => id !== null);
  let users: Array<{ id: number; name: string; email: string; role: string; avatarUrl: string | null; createdAt: Date }> = [];
  if (assignedIds.length > 0) {
    users = await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, avatarUrl: usersTable.avatarUrl, createdAt: usersTable.createdAt }).from(usersTable);
  }
  const userMap = new Map(users.map(u => [u.id, u]));

  const data = rows.map(c => ({
    ...c,
    assignedTo: c.assignedToId ? userMap.get(c.assignedToId) ?? null : null,
  }));

  res.json({ data, total: count, page: pageNum, limit: limitNum });
});

router.post("/customers", requireAuth, async (req, res): Promise<void> => {
  const { name, email, company, phone, industry, location, companySize, status, notes, tags, assignedToId } = req.body;
  if (!name || !email) {
    res.status(400).json({ error: "name and email are required" });
    return;
  }
  const [customer] = await db.insert(customersTable).values({
    name, email, company, phone, industry, location, companySize,
    status: status ?? "active", notes, tags: tags ?? [], assignedToId: assignedToId ?? null,
  }).returning();
  res.status(201).json({ ...customer, assignedTo: null });
});

router.get("/customers/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!customer) { res.status(404).json({ error: "Customer not found" }); return; }

  let assignedTo = null;
  if (customer.assignedToId) {
    const [u] = await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, avatarUrl: usersTable.avatarUrl, createdAt: usersTable.createdAt }).from(usersTable).where(eq(usersTable.id, customer.assignedToId));
    assignedTo = u ?? null;
  }
  res.json({ ...customer, assignedTo });
});

router.patch("/customers/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const allowedFields = ["name", "company", "email", "phone", "industry", "location", "companySize", "status", "notes", "tags", "assignedToId"];
  const updates: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in req.body) updates[key] = req.body[key];
  }
  updates.lastInteractionAt = new Date();

  const [customer] = await db.update(customersTable).set(updates).where(eq(customersTable.id, id)).returning();
  if (!customer) { res.status(404).json({ error: "Customer not found" }); return; }

  res.json({ ...customer, assignedTo: null });
});

router.delete("/customers/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(customersTable).where(eq(customersTable.id, id));
  res.sendStatus(204);
});

router.get("/customers/:id/activities", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const rows = await db.select().from(activitiesTable).where(eq(activitiesTable.customerId, id)).orderBy(desc(activitiesTable.createdAt)).limit(50);
  const userIds = rows.map(r => r.userId).filter((uid): uid is number => uid !== null);
  let users: Array<{ id: number; name: string; email: string; role: string; avatarUrl: string | null; createdAt: Date }> = [];
  if (userIds.length > 0) {
    users = await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, avatarUrl: usersTable.avatarUrl, createdAt: usersTable.createdAt }).from(usersTable);
  }
  const userMap = new Map(users.map(u => [u.id, u]));

  const activities = rows.map(a => ({
    ...a,
    user: a.userId ? userMap.get(a.userId) ?? null : null,
    metadata: a.metadata ?? {},
  }));
  res.json(activities);
});

export default router;
