# Nexus CRM

An AI-powered CRM platform for small businesses to manage customers, leads, and sales pipeline.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at /api)
- `pnpm --filter @workspace/crm run dev` — run the CRM frontend (served at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Demo Credentials

- Email: `demo@nexuscrm.io` / Password: `demo1234` (admin)
- Or register a new account at /register

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, Recharts, Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (jsonwebtoken + bcrypt)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions (users, customers, leads, tasks, activities)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/auth.ts` — JWT auth middleware
- `artifacts/crm/src/` — React frontend

## Architecture decisions

- Contract-first: OpenAPI spec generates both React Query hooks (frontend) and Zod schemas (backend validation)
- JWT auth stored in localStorage, axios interceptor injects Bearer token on every request
- Drizzle ORM for type-safe DB queries; schema pushed via `drizzle-kit push`
- AI features use rule-based scoring + email templates (no external AI API required by default)
- Analytics computed live from DB using aggregate SQL queries

## Product

- **Dashboard** — KPI cards (customers, leads, revenue, conversion rate), revenue chart, recent activity feed
- **Customer Management** — searchable/filterable list, customer detail with activity timeline, CRUD
- **Lead Management** — list with scores/priorities, full CRUD with stage tracking
- **Pipeline** — drag-and-drop Kanban board across 7 stages (New → Won/Lost)
- **Analytics** — revenue over time, pipeline funnel, lead sources, team performance, customer growth
- **Tasks** — create and track tasks linked to leads/customers
- **AI Features** — lead scoring (0–100, hot/warm/cold), follow-up email generator (5 templates), business insights

## User preferences

_Populate as you build._

## Gotchas

- Always run codegen after changing openapi.yaml: `pnpm --filter @workspace/api-spec run codegen`
- DB schema changes: `pnpm --filter @workspace/db run push`
- The `leads/pipeline` route must be registered BEFORE `leads/:id` to avoid Express matching "pipeline" as an ID

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
