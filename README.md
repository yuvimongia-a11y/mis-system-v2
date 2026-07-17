# MIS — Expense Reimbursement & Asset Management System (v2)

Full regeneration of the system described in [`BRD-MIS-System.md`](./BRD-MIS-System.md), rebuilt with an
enterprise layered backend architecture and a Next.js 15 frontend.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, TypeScript, Prisma ORM v5 |
| Backend architecture | Routes → Controllers → Services → Repositories, with a dedicated DTO/validation layer (Zod) |
| Database | PostgreSQL |
| Frontend | Next.js 15 (App Router), React, TypeScript, Tailwind CSS v4 |
| UI components | shadcn/ui-style components (Radix UI primitives, hand-written, no external registry dependency) |
| Data fetching | TanStack Query |
| Forms | React Hook Form + Zod |
| Theming | next-themes (light/dark, system-aware) |
| Auth | JWT access + refresh tokens, bcrypt password hashing |
| Docs | Swagger / OpenAPI 3 at `/api/docs` |
| Infra | Docker, Docker Compose |

## Monorepo Structure

```
mis-system/
├── backend/
│   ├── prisma/schema.prisma       # Full data model + seed.ts (demo users/data)
│   └── src/
│       ├── config/                # env, prisma client, logger, swagger
│       ├── dto/                   # Zod request/response schemas + inferred types
│       ├── repositories/          # Thin Prisma data-access layer, one per aggregate
│       ├── services/              # Business logic (approval workflow, asset lifecycle, reports)
│       ├── controllers/           # Express request handlers
│       ├── routes/                # Express routers, annotated with OpenAPI JSDoc
│       ├── middleware/            # auth (JWT+RBAC), validation, upload, error handling
│       ├── jobs/                  # SLA escalation cron job
│       ├── app.ts / server.ts
├── frontend/                      # Next.js 15 App Router SPA
│   └── src/
│       ├── app/login               # Public login page
│       ├── app/(app)/              # Protected shell: dashboard, claims, approvals, assets,
│       │                             reports, admin/*, notifications
│       ├── components/ui/          # shadcn-style primitives (button, table, dialog, select, ...)
│       ├── components/layout/      # Sidebar, topbar, theme toggle, status badge
│       ├── context/auth-context.tsx
│       └── lib/api/                # Typed API modules per backend module
├── docker-compose.yml
└── postman/                        # Full API collection + environment
```

## Requirements Coverage (BRD → Implementation)

- **Auth & RBAC** — 5 roles (Employee, L1 Approver, L2 Approver, Finance, Admin), enforced at the
  Express middleware layer (`authorize(...)`) and mirrored in frontend route/section guards.
- **Expense module** — draft/submit, multi-line items, receipt upload (image/PDF), mandatory
  field+attachment validation before submit, full status lifecycle, edit-and-resubmit, withdraw
  pre-L1, notifications on every status change, search/filter/pagination on claim lists.
- **Two-level approval** — every claim passes L1 then L2 sequentially regardless of amount/category
  (BRD §6.2, BR-1). Mandatory comments on reject/return (BR-2). Self-approval blocked (BR-3).
  Immutable `ApprovalAction` audit trail. Admin reassignment. SLA + escalation cron job. Finance-only
  "mark reimbursed" with payment reference.
- **Asset module** — register, issue, return, transfer, maintenance log, retire/dispose, lost/damaged
  reporting, one-holder-at-a-time (BR-5/BR-6), full per-asset audit trail, search/filter/pagination,
  PDF handover/return acknowledgment document.
- **Reports & dashboards** — role-aware dashboard, claims summary, L1/L2 approval turnaround, spend by
  category/department/employee (chart), asset utilization, warranty-expiry watchlist — exportable to
  CSV, XLSX, and PDF.
- **Admin** — user management, department management, expense category + policy-limit configuration
  (policy limits are informational flags only, per BR-7 — never block submission), SLA configuration,
  org-wide claim monitoring.
- **Non-functional** — Helmet + rate limiting, RBAC on every route, immutable audit logging
  (`AuditLog` + domain-specific `ApprovalAction`/`AssetEvent` trails), responsive Tailwind UI, dark
  mode, pagination on every list endpoint, structured Winston logging, Dockerized for both services.

## Quick Start (Docker)

```bash
cd mis-system
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- Swagger docs: http://localhost:4000/api/docs

Seed demo data once the containers are up:
```bash
docker compose exec backend npm run seed
```

### Demo logins (password for all: `Password@123`)
admin@mis.local · finance@mis.local · l2approver@mis.local · l1approver@mis.local · employee@mis.local

## Local Development (without Docker)

### Backend
```bash
cd backend
cp .env.example .env        # edit DATABASE_URL if needed
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run build                # tsc -p tsconfig.json
npm run dev                  # http://localhost:4000
```

### Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run build
npm run dev                  # http://localhost:3000
```

## Verification performed on this build

This project was built and mechanically verified inside a sandboxed environment with an
allowlisted network (no access to `binaries.prisma.sh`, which is where Prisma's query-engine
binary is hosted). Here is exactly what that means and what was and wasn't verified directly:

- **Frontend**: fully verified. `npm install`, `npx tsc` (via `next build`'s type-check step), and
  `next build` all ran for real, against the actual Next.js 15 + React + TanStack Query + RHF/Zod
  toolchain, and completed with **zero TypeScript errors and zero ESLint warnings**. The production
  standalone server output (`server.js`) was confirmed generated. This is the same build Docker runs.
- **Backend, non-Prisma files** (`utils/`, `dto/`, `middleware/` other than the error handler's
  Prisma-error branch, `config/env.ts`, `config/logger.ts`, `config/swagger.ts`) — fully verified
  with a real `tsc --strict --noEmit` run: **zero errors**.
- **Backend, Prisma-touching files** (`repositories/`, `services/`, the Prisma branch of the error
  handler) — **could not be mechanically type-checked in this sandbox**, because generating Prisma's
  full typed client requires downloading its query-engine binary from `binaries.prisma.sh`, which
  this environment's network allowlist blocks (confirmed via direct testing, including attempts via
  alternate mirrors). Without that binary, `prisma generate` only writes a generic fallback
  `PrismaClient` stub instead of the real schema-specific types, so a `tsc` run against it either
  fails with hundreds of "no exported member" errors that are artifacts of the missing client (not
  real bugs), or silently passes everything as `any` — neither is a meaningful test.
  **On your machine, with normal internet access, `npx prisma generate` will succeed** and produce
  the real typed client; run `npm run build` right after to get a genuine, complete verification.
  The repository code was written to standard, idiomatic Prisma v5 patterns throughout (explicit
  `Prisma.<Model>WhereInput`/`CreateInput`/`UpdateInput` types, `satisfies` for include/select
  shapes, no `as const` arrays passed to `.includes()`, explicit `number` typing around every
  `Decimal` field to avoid the Decimal/number union errors that caused problems in the prior
  version), but I want to be upfront that I could not press the final "zero errors, mechanically
  proven" button on this portion myself in this sandbox.

If `npm run build` in `backend/` does surface an error on your machine, it will be isolated to a
specific repository or service file (the layered architecture keeps Prisma calls out of controllers
entirely), which should make it fast to pinpoint — please share the exact error if that happens.

## Key Design Notes

- Every claim always passes through both L1 and L2 regardless of amount (BRD §6.2).
- Policy limits (BR-7) only set an `exceedsPolicy` informational flag; they never block submission.
- Reimbursement is recorded as a status + optional payment reference; no live payment gateway
  integration in Phase 1, per the BRD's stated constraints.
- SLA escalation runs as a daily cron job (`06:00`) inside the backend container.
- Receipts (≤10MB, JPEG/PNG/WEBP/PDF) are stored on a persistent Docker volume; direct `/uploads`
  static serving is disabled outside development.
