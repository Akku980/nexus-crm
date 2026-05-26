import { Router, type IRouter } from "express";
import { eq, like, and, desc, sql } from "drizzle-orm";
import { db, leadsTable, usersTable, activitiesTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import type { Request } from "express";

const router: IRouter = Router();

function computeScoreLabel(score: number): string {
  if (score >= 70) return "hot";
  if (score >= 40) return "warm";
  return "cold";
}

async function getUserMap(): Promise<Map<number, { id: number; name: string; email: string; role: string; avatarUrl: string | null; createdAt: Date }>> {
  const users = await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, avatarUrl: usersTable.avatarUrl, createdAt: usersTable.createdAt }).from(usersTable);
  return new Map(users.map(u => [u.id, u]));
}

function formatLead(lead: typeof leadsTable.$inferSelect, userMap: Map<number, { id: number; name: string; email: string; role: string; avatarUrl: string | null; createdAt: Date }>) {
  return {
    ...lead,
    value: lead.value ? Number(lead.value) : null,
    assignedTo: lead.assignedToId ? userMap.get(lead.assignedToId) ?? null : null,
  };
}

router.get("/leads", requireAuth, async (req, res): Promise<void> => {
  const { stage, assignedTo, search, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10)));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (stage) conditions.push(eq(leadsTable.stage, stage));
  if (assignedTo) conditions.push(eq(leadsTable.assignedToId, parseInt(assignedTo, 10)));
  if (search) conditions.push(like(leadsTable.name, `%${search}%`));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(leadsTable).where(where);
  const rows = await db.select().from(leadsTable).where(where).orderBy(desc(leadsTable.updatedAt)).limit(limitNum).offset(offset);
  const userMap = await getUserMap();

  res.json({ data: rows.map(l => formatLead(l, userMap)), total: count, page: pageNum, limit: limitNum });
});

router.post("/leads", requireAuth, async (req, res): Promise<void> => {
  const { name, email, company, phone, stage, source, value, notes, priority, tags, assignedToId, customerId } = req.body;
  if (!name || !email) {
    res.status(400).json({ error: "name and email are required" });
    return;
  }
  const score = Math.floor(Math.random() * 40) + 30;
  const [lead] = await db.insert(leadsTable).values({
    name, email, company, phone,
    stage: stage ?? "new",
    source, value: value?.toString(), notes,
    priority: priority ?? "medium",
    tags: tags ?? [],
    assignedToId: assignedToId ?? null,
    customerId: customerId ?? null,
    score,
    scoreLabel: computeScoreLabel(score),
  }).returning();
  const userMap = await getUserMap();
  res.status(201).json(formatLead(lead, userMap));
});

router.get("/leads/pipeline", requireAuth, async (_req, res): Promise<void> => {
  const stages = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"];
  const rows = await db.select().from(leadsTable).orderBy(desc(leadsTable.updatedAt));
  const userMap = await getUserMap();

  const columns = stages.map(stage => {
    const leads = rows.filter(l => l.stage === stage).map(l => formatLead(l, userMap));
    const totalValue = leads.reduce((sum, l) => sum + (l.value ?? 0), 0);
    return { stage, leads, totalValue, count: leads.length };
  });

  res.json({ columns });
});

router.get("/leads/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, id));
  if (!lead) { res.status(404).json({ error: "Lead not found" }); return; }
  const userMap = await getUserMap();
  res.json(formatLead(lead, userMap));
});

router.patch("/leads/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const allowedFields = ["name", "company", "email", "phone", "stage", "source", "notes", "priority", "tags", "assignedToId"];
  const updates: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in req.body) updates[key] = req.body[key];
  }
  if ("value" in req.body) updates.value = req.body.value?.toString() ?? null;

  const [lead] = await db.update(leadsTable).set(updates).where(eq(leadsTable.id, id)).returning();
  if (!lead) { res.status(404).json({ error: "Lead not found" }); return; }
  const userMap = await getUserMap();
  res.json(formatLead(lead, userMap));
});

router.patch("/leads/:id/stage", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { stage } = req.body;
  if (!stage) { res.status(400).json({ error: "stage is required" }); return; }

  const [lead] = await db.update(leadsTable).set({ stage }).where(eq(leadsTable.id, id)).returning();
  if (!lead) { res.status(404).json({ error: "Lead not found" }); return; }

  const { userId } = (req as Request & { user: JwtPayload }).user;
  await db.insert(activitiesTable).values({
    type: "stage_change",
    description: `Lead moved to ${stage}`,
    leadId: id,
    userId,
    metadata: { fromStage: lead.stage, toStage: stage },
  });

  const userMap = await getUserMap();
  res.json(formatLead(lead, userMap));
});

router.delete("/leads/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(leadsTable).where(eq(leadsTable.id, id));
  res.sendStatus(204);
});

export default router;
