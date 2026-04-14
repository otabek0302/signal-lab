# Hook: After Prisma Schema Change

**Trigger**: When `prisma/schema.prisma` is modified

**Problem it solves**: Developers forget to run migration after schema changes,
causing runtime errors when Prisma queries reference fields that don't exist in DB.
The error often surfaces only at runtime (e.g., `Unknown field 'name' for select statement`)
— not at TypeScript compile time — because the Prisma client binary was not regenerated.

---

## Action

When you detect that `prisma/schema.prisma` has been modified, perform the following steps:

### 1. Remind About Migration

Immediately display this reminder:

```
Schema changed — you must run a migration before the backend will work:

  npx prisma migrate dev --name <describe-what-changed>

Examples:
  npx prisma migrate dev --name add_name_field_to_scenario_run
  npx prisma migrate dev --name add_report_model
  npx prisma migrate dev --name remove_deprecated_status_field
```

Do NOT skip this step. Restarting the backend without migrating will cause runtime crashes.

### 2. Remind About Client Regeneration

```
Then regenerate the Prisma TypeScript client:

  npx prisma generate

(migrate dev does this automatically, but if you ran the schema change without migrate dev,
you must run generate manually or TypeScript will show type errors on new fields.)
```

### 3. Check for Affected Service Files

Scan `apps/backend/src/` for all `.ts` files that reference the model that was changed.

For each affected file, check:
- Do any `prisma.<model>.create({ data: {...} })` calls need to include the new field?
- Do any `prisma.<model>.findMany(...)` calls need to select the new field?
- Are any return type interfaces out of date (missing the new field)?

Report findings:
```
Affected service files that may need updating:
- apps/backend/src/scenarios/scenario.service.ts — references ScenarioRun
  → Check: does create() include the new field in { data: {...} }?
  → Check: is the ScenarioRunRecord interface up to date?
```

### 4. Warn If Migration Is Missing

If the developer has modified `schema.prisma` but no corresponding new file appears in
`prisma/migrations/` (i.e., no migration was run yet), warn:

```
WARNING: schema.prisma was changed but no new migration file was found in prisma/migrations/.

The database does NOT reflect the schema change yet.
Queries against the changed model will fail at runtime.

Run: npx prisma migrate dev --name <description>
```

### 5. Docker Reminder

```
Running in Docker?
  docker compose up backend --build

The container's CMD runs `npx prisma migrate deploy` automatically.
But the migration file must exist in prisma/migrations/ first (created by migrate dev locally).
```

---

## Example Scenario

**User action**: Adds `label String?` to `ScenarioRun` in `prisma/schema.prisma`

**Hook response**:
```
Schema changed — run migration:
  npx prisma migrate dev --name add_label_to_scenario_run

Then regenerate client:
  npx prisma generate

Affected files that may need updating:
- apps/backend/src/scenarios/scenario.service.ts
  → ScenarioRunRecord interface may be missing 'label' field
  → runSuccess(), runSlowRequest(), runTeapot() create() calls may need 'label: dto.label ?? null'

WARNING: No migration file found yet. Database does not reflect this change.
```
