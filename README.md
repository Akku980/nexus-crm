# Nexus CRM

> AI-powered CRM platform for small businesses — manage customers, leads, and your entire sales pipeline in one place.

![Nexus CRM](https://img.shields.io/badge/Stack-React%20%2B%20Express%20%2B%20PostgreSQL-blue?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![Node](https://img.shields.io/badge/Node-24-brightgreen?style=flat-square)

---

## Features

- **Dashboard** — KPI cards (customers, leads, revenue, conversion rate), revenue chart, recent activity feed
- **Customer Management** — searchable/filterable list, customer detail with full activity timeline, CRUD
- **Lead Management** — list with AI scores, priorities, and stage tracking
- **Pipeline** — drag-and-drop Kanban board across 7 stages (New → Contacted → Qualified → Proposal → Negotiation → Won / Lost)
- **Analytics** — revenue over time, pipeline funnel, lead sources, team performance, customer growth
- **Tasks** — create and track tasks linked to leads or customers, with due dates and priority
- **AI Features** — rule-based lead scoring (0–100, hot/warm/cold), follow-up email generator (5 templates), business insights panel
- **JWT Auth** — register, login, role-based access (admin / manager / rep)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, shadcn/ui, Recharts, Wouter |
| Backend | Express 5, Node.js 24, TypeScript 5.9 |
| Database | PostgreSQL, Drizzle ORM |
| Auth | JWT (jsonwebtoken + bcrypt) |
| Validation | Zod v4, drizzle-zod |
| API Contract | OpenAPI 3.1 → Orval codegen (React Query hooks + Zod schemas) |
| Build | esbuild (API), Vite (frontend) |
| Package Manager | pnpm workspaces |

---

## Project Structure

```
nexus-crm/
├── artifacts/
│   ├── api-server/          # Express 5 API (port 8080, served at /api)
│   │   └── src/
│   │       ├── routes/      # auth, customers, leads, tasks, activities, analytics, ai
│   │       └── lib/         # auth middleware, logger
│   └── crm/                 # React + Vite frontend (served at /)
│       └── src/
│           ├── pages/       # Dashboard, Customers, Leads, Pipeline, Analytics, Tasks, AI
│           ├── components/  # Shared UI components
│           └── lib/         # axios instance with JWT interceptor
├── lib/
│   ├── api-spec/            # OpenAPI 3.1 contract (source of truth)
│   │   └── openapi.yaml
│   ├── api-hooks/           # Generated React Query hooks (via Orval)
│   ├── api-zod/             # Generated Zod schemas (via Orval)
│   └── db/                  # Drizzle ORM schema + config
│       └── src/schema/      # users, customers, leads, tasks, activities
└── scripts/                 # Utility scripts
```

---

## Getting Started

### Prerequisites

- Node.js 24+
- pnpm 10+
- PostgreSQL database

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Set environment variables
#    DATABASE_URL=postgres://...
#    SESSION_SECRET=your-jwt-secret

# 3. Push database schema
pnpm --filter @workspace/db run push

# 4. Start API server
pnpm --filter @workspace/api-server run dev

# 5. Start frontend (in another terminal)
pnpm --filter @workspace/crm run dev
```

The app runs at `http://localhost:5173` by default.

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `demo@nexuscrm.io` | `demo1234` |

---

## API Overview

All endpoints are prefixed with `/api`.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Current user info |
| GET/POST | `/api/customers` | List / create customers |
| GET/PUT/DELETE | `/api/customers/:id` | Get / update / delete customer |
| GET/POST | `/api/leads` | List / create leads |
| GET | `/api/leads/pipeline` | Kanban pipeline grouped by stage |
| GET/PUT/DELETE | `/api/leads/:id` | Get / update / delete lead |
| GET/POST | `/api/tasks` | List / create tasks |
| GET/POST | `/api/activities` | List / create activity entries |
| GET | `/api/analytics/dashboard` | KPI cards + chart data |
| POST | `/api/ai/score-lead/:id` | Run AI lead scoring |
| POST | `/api/ai/generate-email` | Generate follow-up email |
| GET | `/api/ai/insights` | Business insights panel |

Full spec: [`lib/api-spec/openapi.yaml`](lib/api-spec/openapi.yaml)

---

## Development

```bash
# Typecheck everything
pnpm run typecheck

# Regenerate API hooks + Zod schemas after editing openapi.yaml
pnpm --filter @workspace/api-spec run codegen

# Push DB schema changes
pnpm --filter @workspace/db run push

# Build all packages
pnpm run build
```

---

## Architecture Decisions

- **Contract-first API** — OpenAPI spec drives both the React Query hooks on the frontend and the Zod validation schemas on the backend. Changing the API means editing one file (`openapi.yaml`) and running codegen.
- **JWT in localStorage** — Simple auth flow for SaaS demo; axios interceptor automatically attaches `Bearer` token to every request.
- **AI without external APIs** — Lead scoring and email generation use rule-based logic so the app works fully offline with no API keys required.
- **Live analytics** — All KPIs and charts are computed via SQL aggregates on the fly; no caching layer needed at this scale.

---

## License

MIT
