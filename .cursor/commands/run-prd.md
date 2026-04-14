# Command: Run PRD

Execute a PRD through the Signal Lab orchestrator pipeline.

## Step 1 — Get the PRD Path

Ask the user: "What is the path to the PRD file you want to execute?"

Accept paths in these formats:
- Relative: `prds/002_prd-observability-demo.md`
- Absolute: `/Users/.../signal-lab/prds/002_prd-observability-demo.md`

If the file does not exist, report the error and stop. Do not invent requirements.

## Step 2 — Read the PRD

Read the PRD file in full. Confirm to the user:
- File read successfully: ✅
- PRD title and version (if present)
- Number of features/requirements detected

## Step 3 — Launch the Orchestrator

Invoke the Signal Lab orchestrator skill with the PRD content:

```
Use @signal-lab-orchestrator skill with the following PRD:

[paste full PRD content here]
```

Reference: `.cursor/skills/signal-lab-orchestrator/SKILL.md`

The orchestrator will run a 7-phase pipeline:
1. PRD Analysis
2. Codebase Scan
3. Planning
4. Decomposition
5. Implementation
6. Review
7. Report

## Step 4 — Monitor Execution

Track each phase as it completes. If a phase fails:
- Report which phase failed and why
- Ask the user whether to retry the phase or abort
- Do not continue to the next phase without user confirmation on failure

## Step 5 — Report Execution Status

After the orchestrator completes (or fails), report:

```
## PRD Execution Report

PRD: <filename>
Status: ✅ Complete / ❌ Failed / ⚠️ Partial

### Phases
| Phase              | Status | Duration |
|--------------------|--------|----------|
| PRD Analysis       | ✅/❌  | Xs       |
| Codebase Scan      | ✅/❌  | Xs       |
| Planning           | ✅/❌  | Xs       |
| Decomposition      | ✅/❌  | Xs       |
| Implementation     | ✅/❌  | Xs       |
| Review             | ✅/❌  | Xs       |
| Report             | ✅/❌  | Xs       |

### Tasks Completed
- <list each implemented task>

### Tasks Failed
- <list each failed task with reason>

### Next Steps
- <what the user should do next, e.g., run tests, review changes, deploy>

### Context File
Execution context saved at: .execution/<timestamp>/context.json
(Resume by running /run-prd with --resume flag and the context path)
```
