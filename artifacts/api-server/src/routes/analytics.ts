import { Router, type IRouter } from "express";
import { eq, and, gte, sql, desc } from "drizzle-orm";
import { db, customersTable, leadsTable, tasksTable, usersTable, activitiesTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/analytics/dashboard", requireAuth, async (_req, res): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [{ totalCustomers }] = await db.select({ totalCustomers: sql<number>`count(*)::int` }).from(customersTable);
  const [{ activeLeads }] = await db.select({ activeLeads: sql<number>`count(*)::int` }).from(leadsTable).where(
    and(sql`stage NOT IN ('won', 'lost')`)
  );
  const [{ dealsWon }] = await db.select({ dealsWon: sql<number>`count(*)::int` }).from(leadsTable).where(eq(leadsTable.stage, "won"));
  const [{ totalLeads }] = await db.select({ totalLeads: sql<number>`count(*)::int` }).from(leadsTable);
  const [{ totalRevenue }] = await db.select({ totalRevenue: sql<number>`coalesce(sum(value::numeric), 0)::float` }).from(leadsTable).where(eq(leadsTable.stage, "won"));
  const [{ hotLeads }] = await db.select({ hotLeads: sql<number>`count(*)::int` }).from(leadsTable).where(eq(leadsTable.scoreLabel, "hot"));
  const [{ tasksOverdue }] = await db.select({ tasksOverdue: sql<number>`count(*)::int` }).from(tasksTable).where(
    and(sql`due_at < NOW()`, sql`status NOT IN ('done', 'cancelled')`)
  );
  const [{ newCustomersThisMonth }] = await db.select({ newCustomersThisMonth: sql<number>`count(*)::int` }).from(customersTable).where(gte(customersTable.createdAt, startOfMonth));
  const [{ newLeadsThisMonth }] = await db.select({ newLeadsThisMonth: sql<number>`count(*)::int` }).from(leadsTable).where(gte(leadsTable.createdAt, startOfMonth));

  const conversionRate = totalLeads > 0 ? Math.round((dealsWon / totalLeads) * 100 * 10) / 10 : 0;
  const monthlyGrowth = 12.5; // Would compute from historical data in production

  res.json({
    totalCustomers,
    activeLeads,
    dealsWon,
    conversionRate,
    totalRevenue,
    monthlyGrowth,
    hotLeads,
    tasksOverdue,
    newCustomersThisMonth,
    newLeadsThisMonth,
  });
});

router.get("/analytics/revenue", requireAuth, async (req, res): Promise<void> => {
  const months = Math.min(12, parseInt((req.query.months as string) ?? "6", 10));
  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const [{ revenue }] = await db.select({ revenue: sql<number>`coalesce(sum(value::numeric), 0)::float` }).from(leadsTable).where(
      and(eq(leadsTable.stage, "won"), gte(leadsTable.updatedAt, start), sql`updated_at <= ${end.toISOString()}`)
    );
    const [{ deals }] = await db.select({ deals: sql<number>`count(*)::int` }).from(leadsTable).where(
      and(eq(leadsTable.stage, "won"), gte(leadsTable.updatedAt, start), sql`updated_at <= ${end.toISOString()}`)
    );
    result.push({
      month: start.toLocaleString("default", { month: "short", year: "numeric" }),
      revenue,
      deals,
    });
  }
  res.json(result);
});

router.get("/analytics/pipeline-funnel", requireAuth, async (_req, res): Promise<void> => {
  const stages = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"];
  const result = [];
  for (const stage of stages) {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(leadsTable).where(eq(leadsTable.stage, stage));
    const [{ value }] = await db.select({ value: sql<number>`coalesce(sum(value::numeric), 0)::float` }).from(leadsTable).where(eq(leadsTable.stage, stage));
    result.push({ stage, count, value });
  }
  res.json(result);
});

router.get("/analytics/lead-sources", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db.select({
    source: leadsTable.source,
    count: sql<number>`count(*)::int`,
    wonCount: sql<number>`count(*) filter (where stage = 'won')::int`,
  }).from(leadsTable).groupBy(leadsTable.source);

  const result = rows.map(r => ({
    source: r.source ?? "Unknown",
    count: r.count,
    conversionRate: r.count > 0 ? Math.round((r.wonCount / r.count) * 100 * 10) / 10 : 0,
  }));
  res.json(result);
});

router.get("/analytics/team-performance", requireAuth, async (_req, res): Promise<void> => {
  const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
  const result = [];
  for (const user of users) {
    const [{ dealsWon }] = await db.select({ dealsWon: sql<number>`count(*)::int` }).from(leadsTable).where(and(eq(leadsTable.assignedToId, user.id), eq(leadsTable.stage, "won")));
    const [{ leadsManaged }] = await db.select({ leadsManaged: sql<number>`count(*)::int` }).from(leadsTable).where(eq(leadsTable.assignedToId, user.id));
    const [{ revenue }] = await db.select({ revenue: sql<number>`coalesce(sum(value::numeric), 0)::float` }).from(leadsTable).where(and(eq(leadsTable.assignedToId, user.id), eq(leadsTable.stage, "won")));
    result.push({
      userId: user.id,
      name: user.name,
      dealsWon,
      leadsManaged,
      conversionRate: leadsManaged > 0 ? Math.round((dealsWon / leadsManaged) * 100 * 10) / 10 : 0,
      revenue,
    });
  }
  res.json(result);
});

router.get("/analytics/customer-growth", requireAuth, async (_req, res): Promise<void> => {
  const result = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const [{ customers }] = await db.select({ customers: sql<number>`count(*)::int` }).from(customersTable).where(
      and(gte(customersTable.createdAt, start), sql`created_at <= ${end.toISOString()}`)
    );
    const [{ leads }] = await db.select({ leads: sql<number>`count(*)::int` }).from(leadsTable).where(
      and(gte(leadsTable.createdAt, start), sql`created_at <= ${end.toISOString()}`)
    );
    result.push({
      month: start.toLocaleString("default", { month: "short", year: "numeric" }),
      customers,
      leads,
    });
  }
  res.json(result);
});

export default router;
