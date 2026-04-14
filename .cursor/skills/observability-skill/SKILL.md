---
name: observability-skill
description: Add Prometheus metrics, structured JSON logs, and Sentry error capture to any NestJS service in Signal Lab
---

# Observability Skill

## When to Use

Invoke this skill whenever you:
- Add a new NestJS service method that processes a request or runs a job
- Add a new endpoint and need to instrument it end-to-end
- Extend an existing service with a new code path that could fail silently
- Notice a service method that logs or increments metrics inconsistently

## What This Skill Does

Guides you through adding the full observability triad to a NestJS service:
1. Prometheus metric increment (counter) and/or observation (histogram)
2. Structured JSON log at every outcome (success, warn, error)
3. Sentry exception capture — for unhandled server errors only

---

## Step-by-Step Instructions

### Step 1 — Inject MetricsService

Ensure `MetricsService` is injected into the service that needs instrumentation. It is provided globally via `MetricsModule`.

```typescript
// In your service constructor
constructor(
  private readonly prisma: PrismaService,
  private readonly metrics: MetricsService,
) {}
```

If the service is new, also add it to the imports of your feature module:

```typescript
// your-feature.module.ts
@Module({
  imports: [],            // PrismaModule is global — no need to import
  controllers: [YourFeatureController],
  providers: [YourFeatureService, MetricsService],  // only if not already global
})
export class YourFeatureModule {}
```

Check `apps/backend/src/metrics/metrics.module.ts` — if MetricsModule is already imported in AppModule and exported, you only need to import MetricsModule in your feature module, not re-provide MetricsService.

---

### Step 2 — Add a Metric Increment (Counter)

For every code path that represents a discrete event, call `this.metrics.incrementScenarioRuns(type, status)` or add a new counter method to `MetricsService` if you are tracking a new domain.

**Existing counter — use for scenario runs:**
```typescript
this.metrics.incrementScenarioRuns(type, 'success'); // or 'error'
```

**New counter — add to MetricsService first:**
```typescript
// In MetricsService constructor:
this.myFeatureTotal = new Counter({
  name: 'signal_lab_my_feature_total',
  help: 'Total number of my_feature events',
  labelNames: ['action', 'status'],
  registers: [this.registry],
});

// Add a public method:
incrementMyFeature(action: string, status: string): void {
  this.myFeatureTotal.labels(action, status).inc();
}
```

Rules:
- Counter name: `signal_lab_<noun>_total`
- Labels: `snake_case`, low cardinality (avoid user IDs, emails, free-form strings)
- One Counter instance per metric — never `new Counter()` inside a service method

---

### Step 3 — Observe Duration (Histogram)

For endpoints where latency matters, record elapsed time:

```typescript
const startTime = Date.now();

// ... do the work ...

const duration = Date.now() - startTime;
this.metrics.observeScenarioRunDuration(type, duration); // converts ms → seconds internally
```

**Adding a new histogram to MetricsService:**
```typescript
// In MetricsService constructor:
this.myFeatureDurationSeconds = new Histogram({
  name: 'signal_lab_my_feature_duration_seconds',
  help: 'Duration of my_feature operations in seconds',
  labelNames: ['action'],
  buckets: [0.05, 0.1, 0.5, 1, 2, 5, 10],
  registers: [this.registry],
});

// Add a public method:
observeMyFeatureDuration(action: string, durationMs: number): void {
  this.myFeatureDurationSeconds.labels(action).observe(durationMs / 1000);
}
```

Histogram name: `signal_lab_<noun>_duration_seconds`

---

### Step 4 — Add Structured JSON Logs

Every code path must emit a JSON log. Match the level to the outcome:

**Success path — `this.logger.log()`:**
```typescript
this.logger.log(
  JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    message: 'Operation completed successfully',
    context: 'YourFeatureService',
    scenarioType: type,         // or relevant domain field
    scenarioId: record.id,      // or entity ID
    duration,
    error: null,
  }),
);
```

**Warning path (slow, degraded) — `this.logger.warn()`:**
```typescript
this.logger.warn(
  JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'warn',
    message: 'Operation completed but was slow',
    context: 'YourFeatureService',
    scenarioType: type,
    scenarioId: record.id,
    duration,
    slow: true,
    error: null,
  }),
);
```

**Error path — `this.logger.error()`:**
```typescript
this.logger.error(
  JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'error',
    message: 'Operation failed',
    context: 'YourFeatureService',
    scenarioType: type,
    scenarioId: record?.id ?? null,
    duration,
    error: e instanceof Error ? e.message : String(e),
  }),
);
```

Required fields: `timestamp`, `level`, `message`, `context`. All other fields are recommended for traceability.

---

### Step 5 — Add Sentry Capture (Unhandled Server Errors Only)

Sentry is ONLY for unexpected server-side exceptions (`system_error` type or equivalent logic errors). Do NOT add Sentry to validation errors or expected business-rule failures.

```typescript
import * as Sentry from '@sentry/node';

// Only in the error scenario where an unhandled exception occurs:
const error = new Error('Descriptive message about what went wrong');
Sentry.captureException(error);

// Then throw the NestJS exception:
throw new InternalServerErrorException('An internal server error occurred');
```

Do NOT import Sentry in new feature modules. It is already imported in `ScenarioService`. If you are adding a new domain service that handles truly unhandled failures, the import is allowed ONLY in that service — not in controllers or modules.

---

### Step 6 — Verify the Metric Appears at GET /metrics

After implementing:

```bash
curl http://localhost:3001/api/metrics | grep signal_lab
```

Expected output includes your new metric:
```
# HELP signal_lab_my_feature_total Total number of my_feature events
# TYPE signal_lab_my_feature_total counter
signal_lab_my_feature_total{action="create",status="success"} 3
```

If the metric is missing:
- Check that `MetricsService` method is actually called in the code path you triggered
- Check that the `Counter`/`Histogram` was registered with `registers: [this.registry]`
- Restart the backend if you added new metrics (constructor runs once on boot)

---

### Step 7 — Verify Logs Appear in Loki

Open Grafana at `http://localhost:3200` and run the LogQL query:

```logql
{app="backend"} | json | level="error"
```

For structured JSON logs to parse correctly in Loki, they must be valid JSON with no surrounding text. Ensure you use `JSON.stringify({...})` and nothing else in the log call.

Common LogQL filters:
```logql
{app="backend"} | json | scenarioType="system_error"
{app="backend"} | json | duration > 2000
{app="backend"} | json | level="error" | error != ""
```

---

### Step 8 — Add a Grafana Panel (if new metric)

If you added a brand-new metric that should be tracked over time:

1. Open Grafana at `http://localhost:3200` → the Signal Lab dashboard
2. Click "Edit" → "Add panel"
3. Use the PromQL query:
   ```promql
   rate(signal_lab_my_feature_total[5m])
   ```
   or for histograms:
   ```promql
   histogram_quantile(0.95, rate(signal_lab_my_feature_duration_seconds_bucket[5m]))
   ```
4. Set a meaningful panel title and unit (ops/s for counters, seconds for histograms)
5. Save the dashboard — Grafana provisioning in `docker/grafana/dashboards/` persists it

---

## Code Examples — Complete Service Method

```typescript
private async runMyScenario(
  type: ScenarioType,
  name: string | undefined,
): Promise<{ id: string; status: string; duration: number }> {
  const startTime = Date.now();

  const record = await this.prisma.scenarioRun.create({
    data: { type, status: 'completed', name: name ?? null },
  });

  const duration = Date.now() - startTime;

  // Step 2: counter
  this.metrics.incrementScenarioRuns(type, 'success');
  // Step 3: histogram
  this.metrics.observeScenarioRunDuration(type, duration);

  // Step 4: structured log
  this.logger.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      message: 'My scenario completed successfully',
      context: 'ScenariosService',
      scenarioType: type,
      scenarioId: record.id,
      duration,
      error: null,
    }),
  );

  return { id: record.id, status: 'completed', duration };
}
```

---

## Observability Checklist

Before marking the endpoint complete, verify each item:

- [ ] `MetricsService` is injected in the service constructor
- [ ] Counter is incremented on ALL code paths (success AND error)
- [ ] Histogram observation is recorded for latency-sensitive paths
- [ ] New metrics are defined ONLY in `MetricsService`, not inline
- [ ] `GET /api/metrics` returns the new metric name
- [ ] Every log call uses `JSON.stringify({...})` with required fields
- [ ] Loki query `{app="backend"} | json` shows structured fields
- [ ] Sentry capture added ONLY for unhandled server errors
- [ ] Grafana panel added (or updated) for new metric if needed
- [ ] No `new Counter()` or `new Histogram()` outside `MetricsService`
