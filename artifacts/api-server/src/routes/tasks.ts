import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, tasksTable, usersTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

async function getUserMap() {
  const users = await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, avatarUrl: usersTable.avatarUrl, createdAt: usersTable.createdAt }).from(usersTable);
  return new Map(users.map(u => [u.id, u]));
}

router.get("/tasks", requireAuth, async (req, res): Promise<void> => {
  const { status, assignedTo } = req.query as Record<string, string>;
  const conditions = [];
  if (status) conditions.push(eq(tasksTable.status, status));
  if (assignedTo) conditions.push(eq(tasksTable.assignedToId, parseInt(assignedTo, 10)));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db.select().from(tasksTable).where(where).orderBy(desc(tasksTable.createdAt));
  const userMap = await getUserMap();
  const tasks = rows.map(t => ({ ...t, assignedTo: t.assignedToId ? userMap.get(t.assignedToId) ?? null : null }));
  res.json(tasks);
});

router.post("/tasks", requireAuth, async (req, res): Promise<void> => {
  const { title, description, priority, dueAt, assignedToId, customerId, leadId } = req.body;
  if (!title) {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const [task] = await db.insert(tasksTable).values({
    title, description,
    priority: priority ?? "medium",
    dueAt: dueAt ? new Date(dueAt) : null,
    assignedToId: assignedToId ?? null,
    customerId: customerId ?? null,
    leadId: leadId ?? null,
  }).returning();
  const userMap = await getUserMap();
  res.status(201).json({ ...task, assignedTo: task.assignedToId ? userMap.get(task.assignedToId) ?? null : null });
});

router.patch("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const allowedFields = ["title", "description", "status", "priority"];
  const updates: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in req.body) updates[key] = req.body[key];
  }
  if ("dueAt" in req.body) updates.dueAt = req.body.dueAt ? new Date(req.body.dueAt) : null;

  const [task] = await db.update(tasksTable).set(updates).where(eq(tasksTable.id, id)).returning();
  if (!task) { res.status(404).json({ error: "Task not found" }); return; }

  const userMap = await getUserMap();
  res.json({ ...task, assignedTo: task.assignedToId ? userMap.get(task.assignedToId) ?? null : null });
});

router.delete("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(tasksTable).where(eq(tasksTable.id, id));
  res.sendStatus(204);
});

export default router;
