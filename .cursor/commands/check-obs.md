# Command: Check Observability

Perform a full observability audit of the Signal Lab backend. Read the source files and report pass/fail for each check.

## Step 1 — Read All Backend Service Files

Read the following files:
- `apps/backend/src/scenarios/scenario.service.ts`
- `apps/backend/src/metrics/metrics.service.ts`
- `apps/backend/src/main.ts`
- `apps/backend/src/app.module.ts`
- `docker/prometheus/prometheus.yml`
- `docker/grafana/dashboards/` — list all dashboard JSON files and read them

If there are additional service files in other domain directories under `apps/backend/src/`, read those too.

## Step 2 — Audit Each Scenario Type

For every scenario type handled in `ScenariosService` (success, validation_error, system_error, slow_request, teapot), check:

### Check A: Metric Increment
- [ ] `this.metrics.incrementScenarioRuns(type, 'success')` or `'error'` is called
- [ ] The call is on ALL code paths (not only the happy path)

### Check B: Structured JSON Log
- [ ] `this.logger.log/warn/error(JSON.stringify({...}))` is called
- [ ] The JSON object contains: `timestamp`, `level`, `message`, `scenarioType`
- [ ] The JSON object contains `scenarioId` where a DB record was created
- [ ] The JSON object contains `duration` where timing is tracked
- [ ] The JSON object contains `error` field (may be `null` on success)

### Check C: Sentry Capture
- [ ] `Sentry.captureException()` is called for `system_error` only
- [ ] `Sentry.captureException()` is NOT called for validation_error, success, slow_request, or teapot

## Step 3 — Audit MetricsService

Read `apps/backend/src/metrics/metrics.service.ts` and check:

- [ ] `scenario_runs_total` counter is defined (Counter with `type` and `status` labels)
- [ ] `scenario_run_duration_seconds` histogram is defined (Histogram with `type` label)
- [ ] `http_requests_total` counter is defined (Counter with `method`, `path`, `status_code` labels)
- [ ] All metrics use `registers: [this.registry]` — no global registry
- [ ] All metric names follow `signal_lab_<noun>_total` / `signal_lab_<noun>_seconds` convention
- [ ] No inline `new Counter()` or `new Histogram()` outside MetricsService constructor

## Step 4 — Audit Prometheus Configuration

Read `docker/prometheus/prometheus.yml` and check:

- [ ] A scrape job targets the backend service (host: `backend:3001` or equivalent)
- [ ] The scrape path is `/api/metrics` (or whatever the MetricsController exposes)
- [ ] Scrape interval is defined (e.g., `scrape_interval: 15s`)
- [ ] Loki is NOT scraped by Prometheus (it uses a different protocol)

## Step 5 — Audit Grafana Dashboard

Read all dashboard JSON files in `docker/grafana/dashboards/` and check:

- [ ] Dashboard has 3 or more panels
- [ ] At least one panel queries `scenario_runs_total` (rate or sum)
- [ ] At least one panel queries `scenario_run_duration_seconds` (histogram_quantile or avg)
- [ ] At least one panel queries a Loki data source (log panel or metric derived from logs)
- [ ] All panels have titles

## Step 6 — Audit Sentry Initialization

Read `apps/backend/src/main.ts` and check:

- [ ] `Sentry.init()` is called BEFORE `NestFactory.create()`
- [ ] Initialization is guarded by `if (process.env.SENTRY_DSN)`
- [ ] `@sentry/node` is NOT imported in any feature module (only `main.ts` and `scenario.service.ts`)

## Step 7 — Report Results

Output a report in this format:

```
## Observability Audit Report

### Scenario Types
| Scenario        | Counter ✅/❌ | Histogram ✅/❌ | JSON Log ✅/❌ | Sentry ✅/❌ |
|-----------------|-------------|----------------|--------------|------------|
| success         |             |                |              | N/A        |
| validation_error|             |                |              | N/A        |
| system_error    |             |                |              |            |
| slow_request    |             |                |              | N/A        |
| teapot          |             |                |              | N/A        |

### MetricsService
- scenario_runs_total defined: ✅/❌
- scenario_run_duration_seconds defined: ✅/❌
- http_requests_total defined: ✅/❌
- Naming convention correct: ✅/❌
- No inline metrics: ✅/❌

### Prometheus Configuration
- Backend scrape job configured: ✅/❌
- Correct metrics path: ✅/❌
- Scrape interval set: ✅/❌

### Grafana Dashboard
- 3+ panels: ✅/❌
- scenario_runs_total panel: ✅/❌
- scenario_run_duration panel: ✅/❌
- Loki log panel: ✅/❌

### Sentry
- Init before NestFactory: ✅/❌
- Guarded by SENTRY_DSN check: ✅/❌
- Not imported in feature modules: ✅/❌

### Issues Found
(List any ❌ items with file path and line number if applicable)

### Recommended Fixes
(For each issue, the exact change needed)
```

If all checks pass, state: "Observability audit complete — all checks passed."
If any checks fail, state the number of failures and list them with exact file locations.
