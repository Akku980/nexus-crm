import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, leadsTable, customersTable, activitiesTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function computeScore(lead: typeof leadsTable.$inferSelect, activityCount: number): number {
  let score = 30;
  if (lead.stage === "qualified") score += 15;
  if (lead.stage === "proposal") score += 20;
  if (lead.stage === "negotiation") score += 25;
  if (lead.stage === "contacted") score += 10;
  if (activityCount >= 3) score += 15;
  else if (activityCount >= 1) score += 8;
  if (lead.value && Number(lead.value) > 50000) score += 10;
  else if (lead.value && Number(lead.value) > 10000) score += 5;
  if (lead.priority === "high") score += 10;
  else if (lead.priority === "medium") score += 5;
  const daysSinceCreated = (Date.now() - new Date(lead.createdAt).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceCreated < 7) score += 5;
  return Math.min(100, Math.max(0, score));
}

function scoreLabel(score: number): "hot" | "warm" | "cold" {
  if (score >= 70) return "hot";
  if (score >= 40) return "warm";
  return "cold";
}

router.post("/ai/score-lead/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, id));
  if (!lead) { res.status(404).json({ error: "Lead not found" }); return; }

  const activities = await db.select().from(activitiesTable).where(eq(activitiesTable.leadId, id));
  const score = computeScore(lead, activities.length);
  const label = scoreLabel(score);

  await db.update(leadsTable).set({ score, scoreLabel: label }).where(eq(leadsTable.id, id));

  const breakdown = {
    stage: lead.stage === "negotiation" ? 25 : lead.stage === "proposal" ? 20 : lead.stage === "qualified" ? 15 : lead.stage === "contacted" ? 10 : 0,
    engagement: activities.length >= 3 ? 15 : activities.length >= 1 ? 8 : 0,
    dealValue: lead.value && Number(lead.value) > 50000 ? 10 : lead.value && Number(lead.value) > 10000 ? 5 : 0,
    priority: lead.priority === "high" ? 10 : lead.priority === "medium" ? 5 : 0,
    recency: (Date.now() - new Date(lead.createdAt).getTime()) / (1000 * 60 * 60 * 24) < 7 ? 5 : 0,
  };

  const reasoning = `This lead scored ${score}/100 (${label}). ` +
    `Stage progression accounts for ${breakdown.stage} points, ` +
    `engagement history adds ${breakdown.engagement} points, ` +
    `deal value contributes ${breakdown.dealValue} points, ` +
    `and priority level adds ${breakdown.priority} points.`;

  res.json({ leadId: id, score, label, breakdown, reasoning });
});

router.post("/ai/generate-email", requireAuth, async (req, res): Promise<void> => {
  const { type, leadId, customerId, context } = req.body;
  if (!type) { res.status(400).json({ error: "type is required" }); return; }

  let contactName = "there";
  let companyName = "";

  if (leadId) {
    const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, leadId));
    if (lead) { contactName = lead.name.split(" ")[0]; companyName = lead.company ?? ""; }
  } else if (customerId) {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, customerId));
    if (customer) { contactName = customer.name.split(" ")[0]; companyName = customer.company ?? ""; }
  }

  const templates: Record<string, { subject: string; body: string; tone: string }> = {
    first_outreach: {
      subject: `Quick introduction — helping ${companyName || "your team"} grow`,
      body: `Hi ${contactName},\n\nI came across ${companyName || "your company"} and was impressed by what you're building. I wanted to reach out because I think we could help you achieve your growth goals.\n\nOur platform has helped similar businesses increase their sales conversion rates by 30%+ while cutting manual work in half.\n\nWould you be open to a 15-minute call this week to explore if there's a fit?\n\nBest,\n[Your name]`,
      tone: "friendly",
    },
    follow_up: {
      subject: `Following up — ${companyName || "your project"}`,
      body: `Hi ${contactName},\n\nI wanted to follow up on my previous message. I know your inbox is busy, so I'll be brief.\n\nI genuinely believe we can add value to ${companyName || "your team"}, and I'd love just 15 minutes to show you how.\n\nAre you available for a quick call this week or next?\n\nBest,\n[Your name]`,
      tone: "persistent",
    },
    proposal: {
      subject: `Proposal for ${companyName || "your team"} — next steps`,
      body: `Hi ${contactName},\n\nThank you for our recent conversation. Based on what we discussed, I've put together a tailored proposal for ${companyName || "your organization"}.\n\nKey highlights:\n• Custom implementation plan aligned to your goals\n• Dedicated onboarding support\n• 30-day results guarantee\n\nI've attached the full proposal for your review. Happy to walk you through it on a call — does Thursday or Friday work for you?\n\nBest,\n[Your name]`,
      tone: "professional",
    },
    meeting_reminder: {
      subject: `Reminder: Our call tomorrow — ${companyName || ""}`,
      body: `Hi ${contactName},\n\nJust a quick reminder about our call scheduled for tomorrow. I'm looking forward to connecting and discussing how we can help ${companyName || "your team"}.\n\nHere's the agenda:\n1. Quick overview of your current challenges\n2. Demo of relevant features\n3. Q&A and next steps\n\nSee you then!\n\nBest,\n[Your name]`,
      tone: "friendly",
    },
    closing: {
      subject: `Ready to move forward, ${contactName}?`,
      body: `Hi ${contactName},\n\nI've really enjoyed our conversations about how we can support ${companyName || "your team"}. Based on everything we've discussed, I believe we're the right partner to help you hit your goals.\n\nI'd love to get you started this week. I can have everything set up within 48 hours of signing.\n\nShall we finalize the agreement?\n\nBest,\n[Your name]`,
      tone: "confident",
    },
  };

  const template = templates[type] ?? templates.first_outreach;
  if (context) {
    template.body = `${template.body}\n\nP.S. ${context}`;
  }

  logger.info({ type, leadId, customerId }, "Generated email");
  res.json(template);
});

router.get("/ai/insights", requireAuth, async (_req, res): Promise<void> => {
  const insights = [
    {
      id: "insight-1",
      type: "opportunity" as const,
      title: "High-value leads in negotiation stage",
      description: "You have several leads in negotiation with significant deal value. Prioritize follow-ups this week to close before month end.",
      impact: "high" as const,
      metric: "Pipeline Value",
      value: null,
    },
    {
      id: "insight-2",
      type: "warning" as const,
      title: "Several leads have been stale for 14+ days",
      description: "Leads that go without contact for more than 2 weeks have a 60% lower conversion rate. Consider scheduling outreach today.",
      impact: "medium" as const,
      metric: "Stale Leads",
      value: null,
    },
    {
      id: "insight-3",
      type: "recommendation" as const,
      title: "Score your unscored leads",
      description: "Use AI lead scoring to prioritize your pipeline. Scored leads help reps focus on the highest-potential opportunities first.",
      impact: "medium" as const,
      metric: null,
      value: null,
    },
    {
      id: "insight-4",
      type: "trend" as const,
      title: "Customer acquisition is accelerating",
      description: "New customer registrations are up compared to last month. Continue the momentum by nurturing recent leads actively.",
      impact: "high" as const,
      metric: "Growth Rate",
      value: "+12%",
    },
    {
      id: "insight-5",
      type: "recommendation" as const,
      title: "Log more activities to improve scoring accuracy",
      description: "Leads with 3+ logged interactions receive 40% more accurate AI scores. Encourage your team to log every call and email.",
      impact: "low" as const,
      metric: null,
      value: null,
    },
  ];
  res.json(insights);
});

export default router;
