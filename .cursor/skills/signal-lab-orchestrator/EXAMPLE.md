# Signal Lab Orchestrator — Worked Example

This document shows the orchestrator executing PRD 002 (Observability Demo).
It illustrates what `context.json` looks like after each phase and what the final report contains.

---

## Invocation

```
Orchestrate PRD: prds/002_prd-observability-demo.md
```

The orchestrator creates:
```
.execution/2026-04-15T14-30-00/context.json
```

---

## PRD 002 Summary (abbreviated)

> PRD 002 adds a functional Signal Lab UI: a scenario form that calls the backend,
> a run history table showing recent runs, and observability links panel pointing
> to Prometheus, Loki, and Grafana.

---

## Phase 1 — PRD Analysis

**Model used**: Fast

`context.json` after Phase 1:

```json
{
  "prd": "prds/002_prd-observability-demo.md",
  "startedAt": "2026-04-15T14:30:00Z",
  "phases": {
    "analysis": {
      "status": "completed",
      "completedAt": "2026-04-15T14:30:45Z",
      "output": {
        "features": [
          {
            "id": "F1",
            "name": "Scenario Form",
            "description": "A form that lets the user select a scenario type and optional name, then calls POST /api/scenarios/run",
            "acceptanceCriteria": [
              "Form renders with scenario type dropdown (all 5 types)",
              "Form submits via POST /api/scenarios/run using TanStack mutation",
              "Success shows a sonner toast with the run ID",
              "Error shows a sonner toast with the error message",
              "Form uses React Hook Form with zod validation"
            ]
          },
          {
            "id": "F2",
            "name": "Run History Table",
            "description": "A table showing the last 20 scenario runs fetched from GET /api/scenarios",
            "acceptanceCriteria": [
              "Table shows: ID, type, status, duration, createdAt",
              "Data fetched via TanStack useQuery polling every 5s",
              "Loading skeleton shown while fetching",
              "Empty state shown when no runs exist"
            ]
          },
          {
            "id": "F3",
            "name": "Observability Links Panel",
            "description": "A panel with links to Prometheus, Grafana, and Loki",
            "acceptanceCriteria": [
              "Links open in new tab",
              "URLs use environment-based config (NEXT_PUBLIC_*)",
              "Panel renders using shadcn Card component"
            ]
          }
        ],
        "constraints": [
          "No global state libraries (no Redux/Zustand)",
          "TanStack Query v5 for all server state",
          "shadcn/ui components only",
          "React Hook Form for all forms"
        ],
        "outOfScope": [
          "Authentication",
          "Backend changes (endpoints already exist)"
        ],
        "dependencies": []
      }
    },
    "codebase_scan": { "status": "pending" },
    "planning": { "status": "pending" },
    "decomposition": { "status": "pending" },
    "implementation": { "status": "pending" },
    "review": { "status": "pending" },
    "report": { "status": "pending" }
  },
  "tasks": [],
  "modelUsage": { "fast": 1, "default": 0 }
}
```

---

## Phase 2 — Codebase Scan

**Model used**: Fast

Key findings:
- `apps/frontend/src/lib/api.ts` already has `runScenario()` and `getScenarioRuns()` — no new API calls needed
- `apps/frontend/src/lib/query-client.ts` already has singleton QueryClient
- `apps/frontend/src/app/page.tsx` references `ScenarioForm`, `RunHistory`, `ObsLinks` components — these need to be created
- No Prisma changes needed (F1, F2, F3 are frontend-only)
- No backend changes needed (endpoints exist)

`context.json` after Phase 2 (integration points section):

```json
"codebase_scan": {
  "status": "completed",
  "completedAt": "2026-04-15T14:31:20Z",
  "output": {
    "integrationPoints": {
      "F1": {
        "modifyFiles": [],
        "createFiles": [
          { "path": "apps/frontend/src/components/scenario-form.tsx", "reason": "New form component" }
        ],
        "prismaChanges": "none",
        "existingMetrics": ["scenario_runs_total", "scenario_run_duration_seconds"],
        "metricsNeeded": []
      },
      "F2": {
        "modifyFiles": [],
        "createFiles": [
          { "path": "apps/frontend/src/components/run-history.tsx", "reason": "Run history table" }
        ],
        "prismaChanges": "none",
        "existingMetrics": [],
        "metricsNeeded": []
      },
      "F3": {
        "modifyFiles": [],
        "createFiles": [
          { "path": "apps/frontend/src/components/obs-links.tsx", "reason": "Observability links panel" }
        ],
        "prismaChanges": "none",
        "existingMetrics": [],
        "metricsNeeded": []
      }
    }
  }
}
```

---

## Phase 3 — Planning

**Model used**: Default

Key plan decisions:
- All three features are frontend-only components
- No Prisma migration needed → zero schema migration risk
- F3 (ObsLinks) has no dependencies → build first as it's simplest
- F2 (RunHistory) depends on `getScenarioRuns` from `api.ts` (already exists) → build second
- F1 (ScenarioForm) depends on `runScenario` from `api.ts` (already exists) and must invalidate the query that F2 uses → build last

`context.json` after Phase 3 (plan section):

```json
"planning": {
  "status": "completed",
  "completedAt": "2026-04-15T14:32:10Z",
  "output": {
    "plan": {
      "featureApproaches": {
        "F3": { "approach": "shadcn Card with 3 anchor links, URLs from env vars", "skills": [] },
        "F2": { "approach": "TanStack useQuery with 5s refetchInterval, shadcn Table", "skills": [] },
        "F1": { "approach": "React Hook Form + zod + TanStack useMutation, sonner toasts", "skills": [] }
      },
      "risks": [
        {
          "type": "query_invalidation",
          "severity": "low",
          "mitigation": "ScenarioForm mutation must invalidate ['scenario-runs'] query key after success"
        }
      ],
      "dependencyOrder": ["F3", "F2", "F1"],
      "testingApproach": "Manual: trigger each scenario type, verify toast, verify run appears in history table"
    }
  }
}
```

---

## Phase 4 — Decomposition

**Model used**: Default

`context.json` after Phase 4 (tasks array):

```json
"tasks": [
  {
    "id": "T01",
    "title": "Create ObsLinks component",
    "description": "shadcn Card with 3 links: Prometheus (port 9090), Grafana (port 3200), Loki (port 3100). Use NEXT_PUBLIC_PROMETHEUS_URL, NEXT_PUBLIC_GRAFANA_URL, NEXT_PUBLIC_LOKI_URL env vars with localhost defaults. Links open in new tab. Use lucide-react ExternalLink icon.",
    "featureId": "F3",
    "files": ["apps/frontend/src/components/obs-links.tsx"],
    "model": "fast",
    "dependsOn": [],
    "skill": "none",
    "status": "pending"
  },
  {
    "id": "T02",
    "title": "Create RunHistory component",
    "description": "TanStack useQuery with queryKey: ['scenario-runs'], queryFn: getScenarioRuns, refetchInterval: 5000. shadcn Table with columns: ID (first 8 chars), type, status, duration (ms or '-'), createdAt (formatted). Show Skeleton while loading. Show empty state text when data is empty array.",
    "featureId": "F2",
    "files": ["apps/frontend/src/components/run-history.tsx"],
    "model": "default",
    "dependsOn": [],
    "skill": "none",
    "status": "pending"
  },
  {
    "id": "T03",
    "title": "Create ScenarioForm component",
    "description": "React Hook Form with zodResolver. Schema: { type: z.enum(['success','validation_error','system_error','slow_request','teapot']), name: z.string().optional() }. shadcn Select for type, shadcn Input for name, shadcn Button for submit. TanStack useMutation with mutationFn: runScenario, onSuccess: invalidate ['scenario-runs'] + sonner toast with run ID, onError: sonner toast with error message. Loading state on button while mutation isPending.",
    "featureId": "F1",
    "files": ["apps/frontend/src/components/scenario-form.tsx"],
    "model": "default",
    "dependsOn": ["T02"],
    "skill": "none",
    "status": "pending"
  }
]
```

Note: `T03` depends on `T02` because the ScenarioForm mutation invalidates the same query key that RunHistory uses — verifying T02 exists first confirms the query key is correct.

---

## Phase 5 — Implementation

**Model used**: T01 → fast, T02 → default, T03 → default

Tasks executed in order: T01, T02, T03

**T01 — ObsLinks** (fast model, ~3 minutes)

Created `apps/frontend/src/components/obs-links.tsx`:
- shadcn Card with CardHeader and CardContent
- 3 links using environment variables with fallback defaults
- lucide-react ExternalLink icon on each link
- Status: `"completed"`

**T02 — RunHistory** (default model, ~8 minutes)

Created `apps/frontend/src/components/run-history.tsx`:
- `useQuery({ queryKey: ['scenario-runs'], queryFn: getScenarioRuns, refetchInterval: 5000 })`
- shadcn Table with 5 columns
- Skeleton component shown while `isLoading`
- Empty state `<p>` when `data?.length === 0`
- Status: `"completed"`

**T03 — ScenarioForm** (default model, ~10 minutes)

Created `apps/frontend/src/components/scenario-form.tsx`:
- zod schema with `z.enum` for type, `z.string().optional()` for name
- `useForm<FormData>({ resolver: zodResolver(schema) })`
- `useMutation({ mutationFn: runScenario, onSuccess: ..., onError: ... })`
- `queryClient.invalidateQueries({ queryKey: ['scenario-runs'] })` on success
- `toast.success(...)` on success, `toast.error(...)` on error
- Button disabled + shows "Running..." while `mutation.isPending`
- Status: `"completed"`

`context.json` after Phase 5 (model usage update):

```json
"modelUsage": { "fast": 2, "default": 3 }
```

---

## Phase 6 — Review

**Model used**: Fast (readonly)

`context.json` after Phase 6:

```json
"review": {
  "status": "completed",
  "output": {
    "review": {
      "F1": {
        "database": "na",
        "backend": "na",
        "frontend": "pass",
        "criteriaResults": [
          { "criterion": "Form renders with scenario type dropdown", "result": "pass", "evidence": "scenario-form.tsx:42 — shadcn Select with all 5 types" },
          { "criterion": "Submits via POST using TanStack mutation", "result": "pass", "evidence": "scenario-form.tsx:28 — useMutation with mutationFn: runScenario" },
          { "criterion": "Success toast with run ID", "result": "pass", "evidence": "scenario-form.tsx:31 — toast.success(`Run ${data.id} completed`)" },
          { "criterion": "Error toast with message", "result": "pass", "evidence": "scenario-form.tsx:34 — toast.error(error.message)" },
          { "criterion": "React Hook Form with zod", "result": "pass", "evidence": "scenario-form.tsx:20 — useForm with zodResolver" }
        ],
        "notes": "All 5 acceptance criteria passed on first review."
      },
      "F2": {
        "database": "na",
        "backend": "na",
        "frontend": "pass",
        "criteriaResults": [
          { "criterion": "Table shows ID, type, status, duration, createdAt", "result": "pass", "evidence": "run-history.tsx:55-80 — 5 TableHead and TableCell columns" },
          { "criterion": "TanStack useQuery polling every 5s", "result": "pass", "evidence": "run-history.tsx:18 — refetchInterval: 5000" },
          { "criterion": "Loading skeleton", "result": "pass", "evidence": "run-history.tsx:24 — Skeleton component rendered when isLoading" },
          { "criterion": "Empty state", "result": "pass", "evidence": "run-history.tsx:90 — empty state paragraph when data.length === 0" }
        ],
        "notes": ""
      },
      "F3": {
        "database": "na",
        "backend": "na",
        "frontend": "pass",
        "criteriaResults": [
          { "criterion": "Links open in new tab", "result": "pass", "evidence": "obs-links.tsx:28 — target='_blank' rel='noopener noreferrer'" },
          { "criterion": "URLs from env config", "result": "pass", "evidence": "obs-links.tsx:8-10 — NEXT_PUBLIC_* with localhost fallbacks" },
          { "criterion": "shadcn Card", "result": "pass", "evidence": "obs-links.tsx:20 — <Card> from @/components/ui/card" }
        ],
        "notes": ""
      }
    }
  }
}
```

---

## Phase 7 — Final Report

**Model used**: Fast

```
## Signal Lab PRD Execution Report

PRD: prds/002_prd-observability-demo.md
Status: ✅ Complete
Executed: 2026-04-15T14:30:00Z → 2026-04-15T14:45:32Z (15m 32s)

### Features
| Feature             | Status  | Backend | Frontend | Database |
|---------------------|---------|---------|----------|----------|
| F1: Scenario Form   | ✅ Done | N/A     | ✅ pass  | N/A      |
| F2: Run History     | ✅ Done | N/A     | ✅ pass  | N/A      |
| F3: Obs Links Panel | ✅ Done | N/A     | ✅ pass  | N/A      |

### Tasks Completed (3/3)
- T01: Create ObsLinks component — ✅ (fast model)
- T02: Create RunHistory component — ✅ (default model)
- T03: Create ScenarioForm component — ✅ (default model)

### Tasks Failed
None

### Manual Steps Required
None — this PRD required no Prisma migrations or Docker rebuilds.

### Model Usage
- Fast model tasks: 2 (T01 + Phase 1, 2, 7)
- Default model tasks: 2 (T02, T03 + Phase 3, 4)

### Next Steps
1. Start the frontend: `docker compose up frontend`
2. Open http://localhost:3000 — the scenario form should be visible
3. Run a "success" scenario and verify the toast appears
4. Verify the run appears in the history table within 5 seconds
5. Click the Grafana link and verify the dashboard shows metric activity

### Context File
.execution/2026-04-15T14-30-00/context.json
```

---

## Key Lessons from This Example

1. **Phase 2 scan saved time**: Discovering that `api.ts` already had both API functions meant T01-T03 had no dependency on new API code. The decomposition correctly reflected this.

2. **Dependency order matters**: Building T02 (RunHistory) before T03 (ScenarioForm) confirmed the `['scenario-runs']` query key before ScenarioForm's `invalidateQueries` call referenced it.

3. **Fast model was sufficient for ObsLinks**: Simple shadcn Card with links is exactly the kind of boilerplate a fast model handles without hallucinations.

4. **Review caught nothing** — which means the decomposition and implementation instructions were precise enough. When review DOES catch issues, the orchestrator retries implementation for that specific domain, not the entire pipeline.
