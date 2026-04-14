---
name: prisma-workflow
description: Safe step-by-step process for Prisma schema changes — adding models, fields, and running migrations in Signal Lab
---

# Prisma Workflow Skill

## When to Use

Invoke this skill when:
- Adding a new model to `prisma/schema.prisma`
- Adding a field to an existing model (e.g., adding `name` to `ScenarioRun`)
- Removing or renaming a model or field
- Changing a field type or constraints

Do NOT use this for query pattern changes — those go in service files without touching the schema.

---

## Project Schema Location

```
signal-lab/
  prisma/
    schema.prisma          ← The only source of truth for DB schema
    migrations/            ← Auto-generated, committed to git, never hand-edited
```

---

## Step-by-Step: Adding a New Model

### Step 1 — Edit `prisma/schema.prisma`

Add your model after the existing models. Follow the existing `ScenarioRun` pattern:

```prisma
model YourNewModel {
  id          String    @id @default(cuid())
  name        String
  status      String    @default("pending")
  metadata    Json?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  // Relations (if any)
  scenarioRun ScenarioRun? @relation(fields: [scenarioRunId], references: [id])
  scenarioRunId String?
}
```

Conventions used in this project:
- Primary key: `id String @id @default(cuid())`
- Timestamps: `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt`
- Nullable fields: use `?` suffix — e.g., `String?`, `Json?`
- Optional relations: use `?` on both the relation and foreign key fields
- No raw SQL column names — Prisma uses camelCase in schema, maps to snake_case in DB automatically

---

### Step 2 — Run Migration (Development)

```bash
# From project root
npx prisma migrate dev --name add_your_new_model

# Example:
npx prisma migrate dev --name add_report_model
npx prisma migrate dev --name add_name_field_to_scenario_run
```

This command:
1. Detects changes between schema and current DB state
2. Creates a new migration file in `prisma/migrations/`
3. Applies the migration to the local database
4. Regenerates the Prisma client automatically

If you see: `The migration contains a destructive change` — read the warning carefully. Dropping columns or tables in development is usually fine; in production it is not.

---

### Step 3 — Regenerate Prisma Client

If `migrate dev` did not automatically regenerate the client (sometimes happens with flag differences):

```bash
npx prisma generate
```

This updates the TypeScript types in `node_modules/@prisma/client`. After this, `this.prisma.yourNewModel.create(...)` will be type-safe.

---

### Step 4 — Restart the Backend Dev Server

The running NestJS process uses the old Prisma client binary. Restart it:

```bash
# If running locally:
# Ctrl+C the process, then:
npm run start:dev

# If running in Docker:
docker compose restart backend
# Or rebuild if Dockerfile changed:
docker compose up backend --build
```

---

### Step 5 — Update the Service

After migration, update the service to use the new model or field:

```typescript
// Using a new model:
const record = await this.prisma.yourNewModel.create({
  data: {
    name: dto.name,
    status: 'pending',
  },
});

// Using a new field on existing model:
const run = await this.prisma.scenarioRun.create({
  data: {
    type,
    status: 'completed',
    name: dto.name ?? null,   // ← new field
  },
});
```

If TypeScript complains about the field not existing, the client was not regenerated — re-run `npx prisma generate`.

---

## Step-by-Step: Adding a Field to Existing Model

### Step 1 — Edit `prisma/schema.prisma`

Example: adding `label` and `priority` to `ScenarioRun`:

```prisma
model ScenarioRun {
  id        String   @id @default(cuid())
  type      String
  status    String
  duration  Int?
  error     String?
  metadata  Json?
  label     String?          // ← new optional field
  priority  Int     @default(0)  // ← new required field with default
  createdAt DateTime @default(now())
}
```

Important: required fields without defaults will fail migration if existing rows exist. Always add a `@default(...)` for required fields on existing tables, or make the field optional with `?`.

### Step 2 — Run Migration

```bash
npx prisma migrate dev --name add_label_priority_to_scenario_run
```

### Step 3 — Regenerate Client

```bash
npx prisma generate
```

### Step 4 — Update Service Queries

Update any `create` or `update` calls to include the new fields where appropriate.

---

## Docker: Migration in Production / Container

In Docker (and production), migrations are applied automatically when the container starts:

```dockerfile
# In apps/backend/Dockerfile — already configured:
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
```

`migrate deploy` (not `migrate dev`) applies pending migrations from the `prisma/migrations/` directory without generating new ones. This is safe for production.

**Never run `migrate dev` in production or inside the running container** — it can create duplicate migration files and break the migration history.

To apply a new migration in Docker:
1. Run `migrate dev` locally → commits the migration file to `prisma/migrations/`
2. Rebuild and restart the container → `migrate deploy` applies it automatically

```bash
# Rebuild container after new migration committed:
docker compose up backend --build
```

---

## Common Mistakes to Avoid

**Mistake 1: Editing migration files manually**
Migration files in `prisma/migrations/` are auto-generated. Never edit them by hand. If a migration is wrong, reset it in dev and re-run `migrate dev`.

**Mistake 2: Running `migrate dev` inside Docker**
This creates migration files inside the container filesystem (lost on restart) and can corrupt the migration history. Always run `migrate dev` on your local machine.

**Mistake 3: Forgetting `npx prisma generate` after schema change**
The TypeScript client is NOT automatically updated when you change `schema.prisma` — only when you run `migrate dev` (which calls generate implicitly) or `generate` explicitly. If you see `Property 'newField' does not exist on type 'ScenarioRun'`, regenerate the client.

**Mistake 4: Required field without default on existing table**
If you add `label String` (non-nullable, no default) to a table that has rows, the migration will fail. Use `label String?` or `label String @default("")`.

**Mistake 5: Using `$queryRaw` to work around schema limitations**
Never use raw SQL. If Prisma doesn't support the operation you need through its API, check the Prisma docs — it almost certainly does. If it truly doesn't, reconsider the schema design.

**Mistake 6: Instantiating PrismaClient directly in a service**
```typescript
// ❌ WRONG
const prisma = new PrismaClient();
await prisma.scenarioRun.findMany();

// ✅ CORRECT
constructor(private readonly prisma: PrismaService) {}
await this.prisma.scenarioRun.findMany();
```

---

## Quick Reference Commands

```bash
# View current schema vs DB diff
npx prisma migrate diff \
  --from-schema-datamodel prisma/schema.prisma \
  --to-local-database

# Apply pending migrations (production-safe)
npx prisma migrate deploy

# Create a new migration from schema changes (dev only)
npx prisma migrate dev --name <descriptive_name>

# Regenerate TypeScript client only
npx prisma generate

# Open Prisma Studio (visual DB browser)
npx prisma studio

# Reset DB completely (DEV ONLY — destroys all data)
npx prisma migrate reset
```

---

## Checklist

- [ ] `prisma/schema.prisma` edited with new model or field
- [ ] New required fields have `@default(...)` or are nullable (`?`)
- [ ] `npx prisma migrate dev --name <description>` ran successfully
- [ ] Migration file committed to git (`prisma/migrations/`)
- [ ] `npx prisma generate` ran (or confirmed it ran as part of migrate dev)
- [ ] Backend dev server restarted
- [ ] Service code updated to use new model/field
- [ ] TypeScript compiles without errors (`npx tsc --noEmit`)
- [ ] Docker: rebuild triggers `migrate deploy` automatically
- [ ] No raw SQL (`$queryRaw`) anywhere in service code
