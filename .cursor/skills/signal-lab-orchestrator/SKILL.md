---
name: signal-lab-orchestrator
description: "Executes a PRD through a 7-phase pipeline: analysis → codebase scan → planning → decomposition → implementation → review → report. Minimizes main context by delegating to subagents."
---

# Signal Lab PRD Orchestrator

## When to Use

Invoke this skill when:
- Implementing a new PRD (Product Requirements Document) against the Signal Lab codebase
- You need to take a spec document and turn it into working, tested, observable code
- A PRD references multiple files, services, or domains that require coordinated changes

Do NOT use this skill for:
- Single-file edits or bug fixes (use `@nestjs-endpoint` or `@observability-skill` directly)
- Answering questions about the codebase (read the file and answer directly)
- Running migrations or schema changes in isolation (use `@prisma-workflow`)

---

## How to Invoke

```
Orchestrate PRD: prds/002_prd-observability-demo.md
```

Or with a full path:

```
Orchestrate PRD: /Users/.../signal-lab/prds/002_prd-observability-demo.md
```

The orchestrator reads the PRD, runs all 7 phases in sequence, and outputs a final report.

---

## Context File

The orchestrator creates a context file at the start of execution:

```
.execution/<timestamp>/context.json
```

Example: `.execution/2026-04-15T14-30-00/context.json`

This file tracks phase status and allows resuming interrupted runs. Structure:

```json
{
  "prd": "prds/002_prd-observability-demo.md",
  "startedAt": "2026-04-15T14:30:00Z",
  "phases": {
    "analysis": { "status": "completed", "completedAt": "...", "output": {...} },
    "codebase_scan": { "status": "completed", "completedAt": "...", "output": {...} },
    "planning": { "status": "in_progress", "startedAt": "..." },
    "decomposition": { "status": "pending" },
    "implementation": { "status": "pending" },
    "review": { "status": "pending" },
    "report": { "status": "pending" }
  },
  "tasks": [],
  "modelUsage": { "fast": 0, "default": 0 }
}
```

### Resume

To resume an interrupted run:

```
Orchestrate PRD: prds/002_prd-observability-demo.md --resume .execution/2026-04-15T14-30-00/context.json
```

The orchestrator reads `context.json`, skips phases with `"status": "completed"`, and continues from the first `"pending"` or `"in_progress"` phase.

---

## Phase 1 — PRD Analysis

**Model**: Fast (Haiku-class)
**Input**: PRD file content
**Output**: Structured requirement list written to `context.json`

### Instructions

Read the PRD file in full. Extract and structure:

1. **Features** — List each distinct feature or capability being added
2. **Acceptance criteria** — Per feature, what are the measurable outcomes?
3. **Constraints** — Any explicit constraints (stack, performance, security)
4. **Out of scope** — What does the PRD explicitly exclude?
5. **Dependencies** — Does this PRD depend on another PRD or existing feature?

Output format in `context.json`:
```json
{
  "features": [
    { "id": "F1", "name": "...", "description": "...", "acceptanceCriteria": ["...", "..."] }
  ],
  "constraints": ["..."],
  "outOfScope": ["..."],
  "dependencies": ["..."]
}
```

Do not make implementation decisions in this phase. Only extract what is in the PRD.

---

## Phase 2 — Codebase Scan

**Model**: Fast (Haiku-class)
**Input**: `context.json` from Phase 1, architecture docs, source files
**Output**: Integration point map written to `context.json`

### Instructions

Read the following files to understand current codebase state:

- `apps/backend/src/app.module.ts` — registered modules
- `apps/backend/src/scenarios/scenario.service.ts` — existing service patterns
- `apps/backend/src/metrics/metrics.service.ts` — existing metrics
- `prisma/schema.prisma` — data models
- `apps/frontend/src/lib/api.ts` — existing API calls
- `apps/frontend/src/app/page.tsx` — current frontend entry
- `docker-compose.yml` — infrastructure services

For each feature identified in Phase 1, identify:
- Which existing files will need modification
- Which new files will need to be created
- Which Prisma models are affected (new or existing)
- Which metrics already exist vs need to be added

Output format in `context.json`:
```json
{
  "integrationPoints": {
    "F1": {
      "modifyFiles": ["apps/backend/src/scenarios/scenario.service.ts"],
      "createFiles": ["apps/backend/src/reports/reports.module.ts"],
      "prismaChanges": "none|new_model|new_fields",
      "metricsNeeded": ["signal_lab_reports_total"]
    }
  }
}
```

---

## Phase 3 — Planning

**Model**: Default (Sonnet-class)
**Input**: Phase 1 + Phase 2 outputs from `context.json`
**Output**: High-level implementation plan with risks

### Instructions

Based on the requirements and integration points, produce:

1. **Implementation approach** — How will you implement each feature? Which patterns apply?
   - Reference `@nestjs-endpoint` skill for new domain endpoints
   - Reference `@observability-skill` for metrics/logs instrumentation
   - Reference `@prisma-workflow` for schema changes

2. **Risk assessment**:
   - Schema migration risk: Does this change require destructive migration?
   - Breaking change risk: Does this change existing API contracts?
   - Observability gap risk: Are there code paths that will be hard to instrument?

3. **Dependency order**: Which features must be built before others?
   Example: Prisma model must be added before service methods that use it.

4. **Testing approach**: What should be verified after implementation?

Output format in `context.json`:
```json
{
  "plan": {
    "approach": "...",
    "risks": [{ "type": "...", "severity": "low|medium|high", "mitigation": "..." }],
    "dependencyOrder": ["F2", "F1", "F3"],
    "testingApproach": "..."
  }
}
```

---

## Phase 4 — Decomposition

**Model**: Default (Sonnet-class)
**Input**: Phase 3 plan from `context.json`
**Output**: Atomic task list with model assignments and dependencies

### Instructions

Break the implementation plan into atomic tasks. Each task should take 5-10 minutes to implement and touch at most 2-3 files.

**Task format**:
```json
{
  "id": "T01",
  "title": "Add ScenarioRun.label field to Prisma schema",
  "featureId": "F1",
  "files": ["prisma/schema.prisma"],
  "model": "fast",
  "dependsOn": [],
  "skill": "prisma-workflow",
  "status": "pending"
}
```

**Model assignment rules**:
- `fast` (Haiku-class): Schema edits, DTO creation, boilerplate module/controller files, adding imports, adding Swagger decorators, adding JSON log lines, reading and summarizing files
- `default` (Sonnet-class): Service business logic, complex Prisma queries, TypeScript interface design, multi-file coordination, error handling patterns, frontend component logic

**Examples**:
| Task | Model |
|------|-------|
| Add field to prisma schema | fast |
| Run prisma migration | fast |
| Create DTO with class-validator | fast |
| Create module boilerplate | fast |
| Add @ApiOperation decorator | fast |
| Write service method with Prisma query | default |
| Write service method with complex branching | default |
| Design TypeScript interfaces for return types | default |
| Add MetricsService call to existing method | fast |
| Add JSON log line to existing method | fast |
| Create frontend component with TanStack Query | default |
| Add Sentry captureException call | fast |
| Write useForm integration with zodResolver | default |
| Add route to api.ts | fast |

**Minimum task list for a typical new endpoint**:
- T01: Schema change (if needed) — fast, prisma-workflow
- T02: DTO file — fast, nestjs-endpoint
- T03: Module file — fast, nestjs-endpoint
- T04: Service file — default, nestjs-endpoint
- T05: Controller file — fast, nestjs-endpoint (after T04)
- T06: Register in AppModule — fast (after T03)
- T07: Add metrics + logs — fast, observability-skill (after T04)
- T08: Frontend api.ts update — fast (after T05)
- T09: Frontend component — default (after T08)

---

## Phase 5 — Implementation

**Model**: 80% fast / 20% default (per task assignment)
**Input**: Task list from Phase 4
**Output**: Working code changes in the codebase

### Instructions

Execute tasks in dependency order. For each task:

1. Read the current state of files the task will modify
2. Implement the change following the relevant rule files:
   - `.cursor/rules/stack-constraints.mdc` — allowed libraries
   - `.cursor/rules/prisma-patterns.mdc` — Prisma usage
   - `.cursor/rules/observability-conventions.mdc` — metrics/logs
   - `.cursor/rules/frontend-patterns.mdc` — frontend patterns
   - `.cursor/rules/error-handling.mdc` — error handling
3. Use the referenced skill if assigned (nestjs-endpoint, observability-skill, prisma-workflow)
4. Update task status in `context.json`: `"status": "completed"` or `"status": "failed"`
5. If a task fails, record the error and pause for user input before continuing

**Critical rules during implementation**:
- Never use `any` TypeScript type
- Never instantiate `PrismaClient` directly
- Always log at every code path outcome
- Always increment a metric at every code path outcome
- Never add `new Counter()` or `new Histogram()` outside MetricsService
- Never import Sentry in new feature modules
- Keep functions under 50 lines
- Keep files under 800 lines

**Prisma tasks**: After editing `schema.prisma`, mark the task as requiring manual step:
```
MANUAL STEP REQUIRED: Run `npx prisma migrate dev --name <description>` and `npx prisma generate`
```

---

## Phase 6 — Review

**Model**: Fast (Haiku-class, readonly)
**Input**: All files modified in Phase 5
**Output**: Pass/fail per acceptance criterion

### Instructions

For each feature in the PRD, verify its acceptance criteria. Read the modified files and check:

**Database domain**:
- Prisma schema has the expected model/field
- Migration file exists in `prisma/migrations/`

**Backend domain**:
- Controller method exists with correct HTTP method and path
- DTO has correct validators
- Service method implements the business logic
- Metrics are instrumented
- Logs are structured JSON
- Swagger decorators are present

**Frontend domain**:
- `api.ts` has the new fetch function
- Component uses TanStack Query (not raw `useState`)
- Form uses React Hook Form (not `useState`)
- shadcn components used (not raw HTML)
- Error toasts shown on mutation failure

**Retry policy**: If a domain fails review, retry the implementation for that domain up to 3 times before marking it as failed and requesting user intervention.

Output format in `context.json`:
```json
{
  "review": {
    "F1": {
      "database": "pass|fail",
      "backend": "pass|fail",
      "frontend": "pass|fail",
      "notes": "..."
    }
  }
}
```

---

## Phase 7 — Report

**Model**: Fast (Haiku-class)
**Input**: All `context.json` data from all phases
**Output**: Final report printed to the user

### Instructions

Generate the final report:

```
## Signal Lab PRD Execution Report

PRD: <filename>
Status: ✅ Complete / ❌ Failed / ⚠️ Partial
Executed: <timestamp>

### Features
| Feature | Status  | Backend | Frontend | Database |
|---------|---------|---------|----------|----------|
| F1: ... | ✅ Done | ✅ pass | ✅ pass  | ✅ pass  |
| F2: ... | ✅ Done | ✅ pass | N/A      | ✅ pass  |

### Tasks Completed (N/M)
- T01: Add ScenarioRun.label — ✅
- T02: Create ReportsDto — ✅
...

### Tasks Failed
- T07: Add Grafana panel — ❌ (reason: dashboard JSON syntax error)

### Manual Steps Required
If any Prisma migrations were part of this run:
1. Run: npx prisma migrate dev --name <description>
2. Run: npx prisma generate
3. Restart: docker compose up backend --build

### Model Usage
- Fast model tasks: N (estimated cost: low)
- Default model tasks: N (estimated cost: medium)

### Next Steps
1. <action the developer should take>
2. <action the developer should take>

### Context File
.execution/<timestamp>/context.json
```

---

## Model Selection Rules

| Task Type | Model | Reason |
|-----------|-------|--------|
| Read and summarize files | fast | Straightforward extraction |
| Create DTO with class-validator | fast | Boilerplate, low complexity |
| Create NestJS module boilerplate | fast | Template-based |
| Add Swagger decorator | fast | Mechanical |
| Add JSON log line | fast | Follows exact format from observability-conventions |
| Add MetricsService call | fast | Follows exact pattern from existing code |
| Add `import` statement | fast | Mechanical |
| Add route to frontend api.ts | fast | Low complexity |
| Register module in AppModule | fast | Single line change |
| Run prisma migration (instruct) | fast | Instruction, not code |
| Write service business logic | default | Branching, error handling, types |
| Design TypeScript interfaces | default | Requires type reasoning |
| Write Prisma query with relations | default | Requires query planning |
| Write multi-step service method | default | Coordination across concerns |
| Write frontend component with state | default | Component architecture |
| Implement useForm + zodResolver | default | Schema and form coordination |
| Debug type errors | default | Requires TS reasoning |
| Plan dependency order | default | Requires holistic view |
| Assess migration risk | default | Requires domain knowledge |
| Write acceptance criteria | default | Requires PRD understanding |
