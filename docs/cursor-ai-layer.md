# Signal Lab — Cursor AI Layer

This document explains the Cursor AI layer for the Signal Lab project: what each file does,
why it was created, and how to use it. A new Cursor chat can read this document and immediately
understand the conventions and tools available without manual onboarding.

---

## Overview

The Cursor AI layer lives in `.cursor/` and consists of:

| Type | Count | Purpose |
|------|-------|---------|
| Rules | 5 | Enforce stack constraints and coding conventions automatically |
| Custom Skills | 4 | Step-by-step guides for recurring implementation patterns |
| Commands | 3 | Prompt templates for multi-step agent workflows |
| Hooks | 2 | Reactive reminders triggered by specific code changes |
| Marketplace Skills | 7 | General knowledge for our specific tech stack |
| Settings | 1 | Wires everything together |

---

## Rules (`.cursor/rules/`)

Rules are applied automatically based on the `globs` pattern in each file's frontmatter.
They tell the AI what is allowed, what is forbidden, and what patterns to follow.

### 1. `stack-constraints.mdc`
**Globs**: `**/*.ts`, `**/*.tsx` — applies to all TypeScript files

**What it fixes**: AI models default to suggesting popular-but-wrong libraries.
Without this rule, a new chat might suggest Redux for state management, SWR for data fetching,
or TypeORM for database access. Any of these would break the project because the codebase
is built around TanStack Query v5, TanStack Query + native fetch, and Prisma respectively.

**Why it matters**: Every new endpoint, component, or feature needs to use exactly the right
libraries. This rule makes the allowed/forbidden list explicit so the AI never suggests
an incompatible dependency.

**Key constraints**:
- Frontend: TanStack Query v5 only (no SWR, no React Query v3), shadcn/ui only, Tailwind only
- Backend: Prisma only (no TypeORM/Sequelize/Mongoose), no `any` type, NestJS platform only
- Infra: Docker Compose, PostgreSQL 16, env vars for all config

---

### 2. `observability-conventions.mdc`
**Globs**: `apps/backend/**/*.ts` — backend only

**What it fixes**: Metric naming is inconsistent without a convention. A new chat might create
a counter called `scenario_runs` instead of `scenario_runs_total`, or `run_duration_ms` instead
of `scenario_run_duration_seconds`. Prometheus and Grafana queries then break because they
reference the wrong metric name.

**Why it matters**: Every metric name used in Prometheus queries, Grafana panels, and alert rules
must match exactly. This rule enforces the naming convention and defines where metrics are created
(MetricsService only) and where Sentry is used (system_error only).

**Key conventions**:
- Counters: `signal_lab_<noun>_total`
- Histograms: `signal_lab_<noun>_duration_seconds`
- All metrics defined in MetricsService, never inline
- Structured JSON logs on every code path
- Sentry only in `main.ts` and ScenarioService for `system_error`

---

### 3. `prisma-patterns.mdc`
**Globs**: `apps/backend/**/*.ts`, `prisma/**/*.prisma`

**What it fixes**: A new chat might create a `new PrismaClient()` inside a feature service
(bypassing the NestJS DI singleton), or use `$queryRaw` for a query it doesn't know
how to express with Prisma's API. Both cause subtle production bugs.

**Why it matters**: PrismaModule is global and provides PrismaService as a singleton.
Bypassing it creates connection pool exhaustion. Raw SQL bypasses TypeScript type safety
and Prisma's schema validation.

**Key patterns**:
- Always inject `PrismaService` via constructor
- Never `new PrismaClient()`
- Never `$queryRaw`
- `migrate dev` in development, `migrate deploy` in Docker/production

---

### 4. `frontend-patterns.mdc`
**Globs**: `apps/frontend/**/*.tsx`, `apps/frontend/**/*.ts`

**What it fixes**: Without this rule, a new chat will use `useState` for server data,
raw `fetch()` in components, or raw HTML `<input>` elements instead of shadcn components.
This creates inconsistent data fetching patterns and breaks the caching behavior TanStack Query provides.

**Why it matters**: All server state goes through TanStack Query so polling, invalidation,
and loading states work uniformly. All forms go through React Hook Form so validation
is schema-driven with zod. All UI goes through shadcn so the design system is consistent.

**Key patterns**:
- `useQuery` / `useMutation` from TanStack Query v5 — no raw `useState` for server data
- `useForm` with `zodResolver` — no controlled inputs via `useState`
- All fetch calls in `src/lib/api.ts` — never in components directly
- shadcn components from `@/components/ui/` — never raw HTML buttons or inputs

---

### 5. `error-handling.mdc`
**Globs**: `**/*.ts`, `**/*.tsx` — all files

**What it fixes**: Without explicit error handling rules, AI-generated code tends to either
swallow errors silently (`catch (e) { }`) or leak stack traces to the client.
Both are dangerous: silent swallowing hides bugs, stack trace leakage exposes internals.

**Why it matters**: The `GlobalExceptionFilter` in `main.ts` catches all unhandled NestJS
exceptions and formats them safely. But it only works if developers throw the right exceptions
(`BadRequestException`, `InternalServerErrorException`). This rule makes that contract explicit.

**Key patterns**:
- Backend: throw typed NestJS exceptions, never return stack traces, log full context server-side
- Frontend: `api.ts` throws `Error` with user-friendly message, components show sonner toast on error

---

## Custom Skills (`.cursor/skills/`)

Skills are detailed how-to guides. Reference them with `@skill-name` in a Cursor chat.

### 1. `observability-skill` — `@observability-skill`

**When to invoke**:
- After writing a new service method
- After adding a new endpoint
- When the `@after-new-endpoint` hook fires a warning

**What it does**: Walks through adding the full observability triad to a NestJS service method:
1. Injecting `MetricsService`
2. Adding a counter increment (`incrementScenarioRuns`) or new counter
3. Adding a histogram observation for latency
4. Adding a structured JSON log at every code path (success/warn/error)
5. Adding `Sentry.captureException()` for unhandled server errors only
6. Verifying `GET /api/metrics` shows the new metric
7. Verifying logs appear in Loki with `{app="backend"} | json`

Contains code examples for all three observability signals and a checklist of 10 items to verify.

**What marketplace doesn't cover**: The marketplace `nestjs-best-practices` skill knows NestJS
patterns but does not know Signal Lab's specific metric naming convention
(`signal_lab_<noun>_total`), the exact JSON log format required for Loki parsing,
or the Sentry policy (only for `system_error`, initialized in `main.ts` only).
This custom skill encodes those project-specific decisions.

---

### 2. `nestjs-endpoint` — `@nestjs-endpoint`

**When to invoke**:
- When adding a new domain to the backend (new controller + service + module + DTO)
- Use the `/add-endpoint` command to drive the process interactively

**What it does**: Full scaffold walkthrough with code templates for Signal Lab's exact module
structure:
1. Module file with correct DI wiring (PrismaModule is global, no need to re-import)
2. DTO with class-validator + @ApiProperty on every field
3. Service with PrismaService + MetricsService injection, Logger, typed return types
4. Controller with full Swagger decorator set
5. AppModule registration
6. Reference to `@observability-skill` for instrumentation

Contains copy-paste code templates with `<Domain>` placeholders and a 15-item checklist.

**What marketplace doesn't cover**: The marketplace `nestjs-best-practices` skill provides
general NestJS patterns, but does not know that PrismaModule is global in this project
(affecting how modules are structured), that MetricsService must always be injected,
or that every service method requires a JSON log. This custom skill bakes those conventions in.

---

### 3. `prisma-workflow` — `@prisma-workflow`

**When to invoke**:
- Before editing `prisma/schema.prisma`
- When the `@after-schema-change` hook fires a warning

**What it does**: Safe step-by-step guide for schema changes:
1. Schema editing conventions (cuid IDs, nullable fields, timestamp patterns)
2. Running `migrate dev` with descriptive names
3. Running `npx prisma generate`
4. Restarting the backend dev server
5. Updating affected service files
6. Docker migration behavior (`migrate deploy` is automatic in containers)
7. 8 common mistakes with explanations of why they fail

Contains the full quick-reference command list for `prisma migrate`, `generate`, `studio`, and `reset`.

**What marketplace doesn't cover**: The marketplace `prisma-orm` skill covers Prisma in general.
It does not know that Signal Lab uses NestJS DI (so `PrismaService` is the right pattern, not
direct `PrismaClient`), that `migrate dev` runs locally while `migrate deploy` runs in Docker
via the Dockerfile CMD, or that required fields added to existing tables need defaults.

---

### 4. `signal-lab-orchestrator` — `@signal-lab-orchestrator`

**When to invoke**:
- When given a PRD file and asked to implement it fully
- Use the `/run-prd` command to launch

**What it does**: Runs a PRD through 7 phases:
1. PRD Analysis (fast model) — extract features and acceptance criteria
2. Codebase Scan (fast model) — identify integration points
3. Planning (default model) — implementation approach and risk assessment
4. Decomposition (default model) — break into atomic 5-10 min tasks with model assignments
5. Implementation (80% fast / 20% default) — execute tasks in dependency order
6. Review (fast model, readonly) — verify acceptance criteria, retry up to 3x per domain
7. Report (fast model) — final summary

Creates `.execution/<timestamp>/context.json` for resumability.
Supports `--resume` flag to continue interrupted runs.

**What marketplace doesn't cover**: The orchestrator is entirely specific to Signal Lab.
It knows which skills to invoke for which task types, which files to read during codebase scan,
how to assign fast vs default models to specific kinds of tasks (e.g., DTO creation → fast,
service logic → default), and how to structure acceptance criteria verification
against Signal Lab's backend and frontend architecture.

---

## Commands (`.cursor/commands/`)

Commands are prompt templates that drive multi-step agent workflows interactively.

### 1. `/add-endpoint`

**Usage**: Type `/add-endpoint` in a Cursor chat

**What it does**: Asks for endpoint name, HTTP method, path, and business logic description,
then drives the full scaffold process:
- Plans files to create/modify
- States acceptance criteria before writing code
- Creates Prisma schema change if needed
- Creates DTO, Service, Controller, Module in order
- Registers in AppModule
- Adds observability (references `@observability-skill`)
- Runs TypeScript and curl verification
- Reports pass/fail per acceptance criterion

**Example use**:
```
/add-endpoint
> Endpoint: reports
> Method: POST
> Path: /reports/generate
> What it does: Takes a date range, queries ScenarioRun for that period, returns summary stats
```

---

### 2. `/check-obs`

**Usage**: Type `/check-obs` in a Cursor chat

**What it does**: Full observability audit across the entire backend:
- Reads every service file in `apps/backend/src/`
- Checks each scenario type for: counter increment, histogram observation, JSON log, Sentry policy
- Checks MetricsService for all 3 required metrics and naming convention compliance
- Checks `prometheus.yml` for correct backend scrape target
- Checks Grafana dashboard JSON for minimum 3 panels
- Checks `main.ts` for Sentry initialization order

Reports `✅ pass / ❌ fail` per item in a structured table with file:line evidence.

**Example use case**: Run this before a PR review or after implementing a new feature
to catch any observability gaps before they become production blind spots.

---

### 3. `/run-prd`

**Usage**: Type `/run-prd` in a Cursor chat

**What it does**: Prompts for a PRD file path, reads it, and launches the
`@signal-lab-orchestrator` skill with that PRD. Tracks execution phase by phase
and reports final status including completed/failed tasks, manual steps required,
model usage summary, and next steps for the developer.

**Example use**:
```
/run-prd
> PRD path: prds/003_prd-reports-feature.md
```

---

## Hooks (`.cursor/hooks/`)

Hooks are reactive reminders that fire when specific code changes are detected.
They prevent the most common mistakes in this codebase.

### 1. `after-schema-change`

**Trigger**: `prisma/schema.prisma` is modified

**Problem it solves**: The most common mistake in Signal Lab development is editing
`schema.prisma` and immediately running the backend without migrating. Prisma queries
then reference fields that don't exist in the database, causing `Unknown field` runtime errors
that only appear on the first DB write — not at startup.

**Concrete example**: A developer adds `name String?` to `ScenarioRun`, then restarts the backend.
The backend starts fine. The first `POST /api/scenarios/run` call with a `name` field crashes
with `Unknown field 'name' for create.data`.

**What the hook does**:
1. Reminds to run `npx prisma migrate dev --name <description>`
2. Reminds to run `npx prisma generate` if migrate dev wasn't used
3. Scans service files that reference the changed model and lists them as potentially needing updates
4. Warns if no new migration file is found in `prisma/migrations/`
5. Reminds about Docker: migration must be committed to git before container rebuild

---

### 2. `after-new-endpoint`

**Trigger**: New `@Get`, `@Post`, `@Put`, `@Patch`, or `@Delete` decorator added to any controller

**Problem it solves**: New endpoints almost always go through the controller → service chain
without the developer explicitly thinking about observability. The endpoint works in local testing
but produces no metrics in Prometheus and no logs in Loki. In production, if it fails, there is
no alert and no log trail.

**Concrete example**: A developer adds `@Post('export')` to `ReportsController` that calls
`reportsService.export(dto)`. The service method creates a DB record. The endpoint works.
But three weeks later, the export feature starts failing silently — there are no Grafana alerts
because the metric was never created, and no Loki logs because the service never logged.

**What the hook does**:
1. Traces the controller method to its service method
2. Checks if `MetricsService` is called in the service method
3. Checks if a JSON structured log is emitted
4. Checks if Swagger decorators (`@ApiOperation`, `@ApiResponse`) are present
5. Reports `✅ / ⚠️ Missing` per item and suggests running `@observability-skill` or `/check-obs`

---

## Marketplace Skills (`.cursor/settings.json`)

Marketplace skills provide general knowledge about technologies in the stack.
They complement the custom skills by covering broad best practices that don't need project-specific customization.

| Skill | Why Chosen | Gap It Fills |
|-------|-----------|--------------|
| `nestjs-best-practices` | NestJS is the core backend framework | Guards, interceptors, middleware, exception filters — general NestJS patterns the AI needs to know |
| `prisma-orm` | Prisma is the only ORM | Schema syntax, relation types, query builder patterns, migration commands |
| `next-best-practices` | Next.js 14 App Router is the frontend | Server vs client component split, metadata API, layout patterns, App Router routing |
| `shadcn-ui` | shadcn is the only UI library | Component API, theming, `npx shadcn add <component>`, accessibility defaults |
| `tailwind-v4-shadcn` | Tailwind is the only CSS solution | Utility class patterns, responsive design, dark mode, integration with shadcn CSS variables |
| `docker-expert` | Docker Compose runs all 8 services | Health checks, volume mounts, service dependencies, build context configuration |
| `postgresql-table-design` | PostgreSQL 16 is the only database | Index design, constraint types, performance considerations for the schema Prisma manages |

### What Custom Skills Cover That Marketplace Doesn't

The marketplace skills are authoritative on their respective technologies in general.
They do not know Signal Lab's specific decisions:

**Observability conventions** (covered by `@observability-skill`):
- The specific metric names (`scenario_runs_total`, `scenario_run_duration_seconds`, `http_requests_total`)
- The JSON log format required for Promtail → Loki → Grafana parsing to work
- The Sentry policy: initialize in `main.ts` before `NestFactory.create()`, guard with `SENTRY_DSN` env check, only `captureException` in `system_error` scenario

**NestJS module structure** (covered by `@nestjs-endpoint`):
- That `PrismaModule` is global — no need to import it in every feature module
- That `MetricsService` must always be injected in every service (not optional)
- That every controller method needs the exact Swagger decorator set used in this project
- The file naming and directory conventions (`scenario.module.ts`, `scenario.service.ts`, etc.)

**Prisma workflow** (covered by `@prisma-workflow`):
- That `PrismaService` is the correct injection point, not `PrismaClient` directly
- That `migrate dev` is a local-only command (Docker uses `migrate deploy` via Dockerfile CMD)
- The specific sequence: edit schema → migrate dev → generate → restart → update service

**PRD execution** (covered by `@signal-lab-orchestrator`):
- Entirely Signal Lab-specific — no marketplace equivalent exists
- Knows which files to read for codebase scanning, which skills to invoke per task type,
  how to structure the context.json format, and how to route tasks to fast vs default models
  based on Signal Lab's specific task taxonomy

---

## Quick Reference

### Starting a New Feature

1. Run `/add-endpoint` and answer the questions
2. The command uses `@nestjs-endpoint` for the scaffold
3. The command uses `@observability-skill` for instrumentation
4. Run `/check-obs` to verify nothing was missed

### Changing the Database Schema

1. Read `@prisma-workflow` before touching `prisma/schema.prisma`
2. The `after-schema-change` hook will remind you of the migration steps
3. Always commit the migration file before rebuilding Docker

### Implementing a PRD

1. Run `/run-prd` and provide the PRD file path
2. The orchestrator runs all 7 phases automatically
3. Review the final report and complete any manual steps listed

### Auditing Observability

1. Run `/check-obs` at any time
2. Fix any `❌ fail` items using `@observability-skill`
3. Verify fixes by re-running `/check-obs`

---

## File Index

```
.cursor/
  rules/
    stack-constraints.mdc          — Allowed/forbidden libraries for all TS files
    observability-conventions.mdc  — Metric naming, log format, Sentry policy
    prisma-patterns.mdc            — PrismaService usage, migration workflow
    frontend-patterns.mdc          — TanStack Query, React Hook Form, shadcn conventions
    error-handling.mdc             — Backend exceptions, frontend error display
  skills/
    observability-skill/
      SKILL.md                     — Full observability instrumentation guide
    nestjs-endpoint/
      SKILL.md                     — Full NestJS domain scaffold guide
    prisma-workflow/
      SKILL.md                     — Safe Prisma schema change workflow
    signal-lab-orchestrator/
      SKILL.md                     — 7-phase PRD execution orchestrator
      COORDINATION.md              — Subagent prompt templates per phase
      EXAMPLE.md                   — Worked example: PRD 002 execution trace
  commands/
    add-endpoint.md                — Interactive endpoint scaffolding command
    check-obs.md                   — Observability audit command
    run-prd.md                     — PRD orchestration launch command
  hooks/
    after-schema-change.md         — Prisma migration reminder
    after-new-endpoint.md          — Observability check on new controller routes
  settings.json                    — Marketplace skill configuration
docs/
  cursor-ai-layer.md               — This document
```
