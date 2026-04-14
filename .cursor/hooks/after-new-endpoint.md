# Hook: After New Endpoint Created

**Trigger**: When a new `@Get()`, `@Post()`, `@Put()`, `@Patch()`, or `@Delete()` decorator
is added to any controller file in `apps/backend/src/`

**Problem it solves**: New endpoints frequently miss observability instrumentation,
causing blind spots in Grafana dashboards and silent failures in production.
A developer adds a route, the feature works locally, but there are no metrics in Prometheus
and no structured logs in Loki — the endpoint is invisible to the ops layer.

---

## Action

When you detect a new HTTP decorator in a controller file, perform the following steps:

### 1. Identify the Controller Method

Find the new method:
- Controller file: `apps/backend/src/<domain>/<domain>.controller.ts`
- Method name and decorator: e.g., `@Post('generate')  async generate(...)`

### 2. Find the Called Service Method

Trace the controller method to the service call it delegates to. For example:

```typescript
// Controller
async generate(@Body() dto: GenerateDto): Promise<unknown> {
  return this.reportsService.generate(dto);  // ← trace to this
}
```

Read the service file to find `reportsService.generate()`.

### 3. Check for MetricsService Call

In the service method, check:

```typescript
// ✅ Expected — MetricsService is called
this.metrics.incrementScenarioRuns(type, 'success');
this.metrics.observeScenarioRunDuration(type, duration);

// ❌ Missing — no metrics call at all
```

If missing, warn:
```
WARNING: New endpoint detected without metrics instrumentation.

Controller: apps/backend/src/reports/reports.controller.ts → POST /reports/generate
Service:    apps/backend/src/reports/reports.service.ts → generate()

Missing: MetricsService call
Fix: Inject MetricsService and call this.metrics.incrementScenarioRuns(...) on every code path.

Run /check-obs or use @observability-skill for full instrumentation guide.
```

### 4. Check for Structured JSON Log

In the service method, check:

```typescript
// ✅ Expected
this.logger.log(JSON.stringify({ timestamp, level, message, context, ... }));

// ❌ Missing — console.log or no log at all
console.log('done');  // wrong
```

If missing, warn:
```
WARNING: New endpoint detected without structured logging.

Service: apps/backend/src/reports/reports.service.ts → generate()

Missing: this.logger.log/warn/error(JSON.stringify({...}))
Fix: Add a JSON-serializable log at every outcome (success, error).
Required fields: timestamp, level, message, context.

Run /check-obs or use @observability-skill for log format spec.
```

### 5. Check for Swagger Decorators

On the controller method, check for:
```typescript
@ApiOperation({ summary: '...' })
@ApiBody({ type: DtoClass })        // for POST/PUT/PATCH
@ApiResponse({ status: 200, description: '...' })
```

If missing, warn:
```
WARNING: New endpoint missing Swagger decorators.

Controller: apps/backend/src/reports/reports.controller.ts → POST /reports/generate

Missing: @ApiOperation, @ApiBody, @ApiResponse
Fix: Add Swagger decorators — the endpoint won't appear in /api/docs without them.
```

### 6. Final Summary

After checks, output a summary:

```
New endpoint detected: POST /api/reports/generate
(apps/backend/src/reports/reports.controller.ts)

Observability check:
- MetricsService call:  ✅ / ⚠️ Missing
- Structured JSON log:  ✅ / ⚠️ Missing
- Swagger decorators:   ✅ / ⚠️ Missing

Next steps:
- Run @observability-skill to add missing instrumentation
- Run /check-obs for a full audit of all endpoints
```

---

## Example Scenario — Missing Observability

**User action**: Adds a new `@Post('export')` method to `ReportsController` that calls
`reportsService.export(dto)`. The service method creates a DB record but has no metrics
or logs.

**Hook response**:
```
New endpoint detected: POST /api/reports/export
(apps/backend/src/reports/reports.controller.ts)

Observability check:
- MetricsService call:  ⚠️ Missing in reportsService.export()
- Structured JSON log:  ⚠️ Missing in reportsService.export()
- Swagger decorators:   ✅ Present

⚠️ New endpoint detected without observability.
Run /check-obs or use @observability-skill to instrument this endpoint.

Without instrumentation, this endpoint will be invisible in Grafana
and failures will produce no alerts.
```

---

## Example Scenario — Full Coverage

**User action**: Adds a `@Get('summary')` route to `HealthController` with full
Swagger decorators. The service method has metrics and a JSON log.

**Hook response**:
```
New endpoint detected: GET /api/health/summary

Observability check:
- MetricsService call:  ✅
- Structured JSON log:  ✅
- Swagger decorators:   ✅

All observability requirements met for this endpoint.
```
