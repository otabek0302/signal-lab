# Command: Add Endpoint

You are adding a new NestJS endpoint to the Signal Lab backend. Follow this exact process.

## Step 1 — Gather Requirements

Ask the user for the following information before writing any code:

1. **Endpoint name / domain** — What is this endpoint about? (e.g., `reports`, `exports`, `health-checks`)
2. **HTTP method** — GET, POST, PUT, PATCH, or DELETE?
3. **Path** — What URL path? (e.g., `/reports`, `/reports/:id`, `/reports/generate`)
4. **What it does** — Describe the business logic: what inputs does it accept, what does it do with Prisma, what does it return?
5. **Does it need a new Prisma model?** — Yes/No. If yes, what fields?

Do not proceed to code until you have all five answers.

## Step 2 — Plan the Scaffold

Based on the answers, declare what files you will create or modify:

```
CREATE apps/backend/src/<domain>/<domain>.module.ts
CREATE apps/backend/src/<domain>/<domain>.service.ts
CREATE apps/backend/src/<domain>/<domain>.controller.ts
CREATE apps/backend/src/<domain>/<domain>.dto.ts
MODIFY apps/backend/src/app.module.ts
MODIFY prisma/schema.prisma       (only if new model needed)
```

State the acceptance criteria before writing any code:
- [ ] `POST /api/<domain>` accepts `{ ... }` and returns `{ ... }`
- [ ] Returns 400 for invalid input
- [ ] Returns 500 with generic message for server errors
- [ ] Metric `signal_lab_<noun>_total` incremented on every call
- [ ] Structured JSON log emitted on every outcome
- [ ] Swagger docs show the endpoint at `/api/docs`

## Step 3 — Prisma Schema (if needed)

If a new Prisma model is required:
1. Edit `prisma/schema.prisma` — add the model following the `ScenarioRun` pattern
2. Run: `npx prisma migrate dev --name add_<model_name>`
3. Run: `npx prisma generate`

Follow `.cursor/rules/prisma-patterns.mdc` for all Prisma work.

## Step 4 — Create the DTO

File: `apps/backend/src/<domain>/<domain>.dto.ts`

- Use `class-validator` decorators on every field
- Use `@ApiProperty` / `@ApiPropertyOptional` on every field
- No `any` type
- Use `!` for required fields, `?` for optional with `@IsOptional()`

## Step 5 — Create the Service

File: `apps/backend/src/<domain>/<domain>.service.ts`

- Inject `PrismaService` and `MetricsService` in the constructor
- Use `private readonly logger = new Logger(<Domain>Service.name)`
- Use Prisma via `this.prisma.<model>` — no raw SQL, no direct PrismaClient
- Every code path logs a structured JSON object via `this.logger.log/warn/error(JSON.stringify({...}))`
- Every code path calls a MetricsService method
- Throw typed NestJS exceptions: `BadRequestException`, `InternalServerErrorException`

## Step 6 — Create the Controller

File: `apps/backend/src/<domain>/<domain>.controller.ts`

- Add `@ApiTags`, `@ApiOperation`, `@ApiBody`, `@ApiResponse` on every route
- Delegate all logic to the service — no business logic in the controller
- Use explicit `@HttpCode(HttpStatus.CREATED)` for POST, etc.

## Step 7 — Create the Module and Register in AppModule

File: `apps/backend/src/<domain>/<domain>.module.ts`
- Wire the controller and service

File: `apps/backend/src/app.module.ts`
- Add `<Domain>Module` to the `imports` array

## Step 8 — Add Observability

Follow `.cursor/skills/observability-skill/SKILL.md`:
- Confirm `MetricsService` is injected
- Add counter increment on every code path
- Add histogram observation for latency-sensitive operations
- Add Sentry capture ONLY for unhandled server errors
- Verify `GET /api/metrics` shows the new metric

## Step 9 — Verify

Run these checks:
```bash
# TypeScript compile check
npx tsc --noEmit

# Test the endpoint
curl -X POST http://localhost:3001/api/<domain> \
  -H "Content-Type: application/json" \
  -d '<valid_payload>'

# Check metrics appeared
curl http://localhost:3001/api/metrics | grep signal_lab

# Check Swagger
open http://localhost:3001/api/docs
```

## Step 10 — Report Back

After implementation, report:
- Files created/modified
- Acceptance criteria: ✅ pass / ❌ fail per item
- Any deviations from the plan and why
