# Signal Lab

A full-stack observability platform with backend API, frontend UI, and a complete monitoring stack (Prometheus, Loki, Grafana).

## Prerequisites

- Docker Desktop 24+
- Git

## Quick Start

### 1. Configure environment

```bash
cp .env.example .env
# Edit .env and set SENTRY_DSN if using Sentry (see Sentry Setup below)
```

### 2. Start all services

```bash
docker compose up -d
```

### 3. Verify backend health

```bash
curl http://localhost:3001/api/health
```

### 4. Stop all services

```bash
docker compose down
```

To also remove volumes (wipes database and Grafana state):

```bash
docker compose down -v
```

## Services

| Service    | URL                          | Description                        |
|------------|------------------------------|------------------------------------|
| Frontend   | http://localhost:3000        | Next.js web UI                     |
| Backend    | http://localhost:3001        | Express/NestJS REST API            |
| Grafana    | http://localhost:3200        | Dashboards (admin / admin)         |
| Prometheus | http://localhost:9090        | Metrics storage and query          |
| Loki       | http://localhost:3100        | Log aggregation                    |
| Postgres   | localhost:5432               | Primary database                   |

> Grafana runs on port **3200** (not 3100, which is reserved for Loki).

## Verification Walkthrough

Follow these steps after `docker compose up -d` to confirm the full observability pipeline is working.

### Step 1 — Run a success scenario

Trigger a scenario run via the backend API:

```bash
curl -X POST http://localhost:3001/api/scenarios/run \
  -H "Content-Type: application/json" \
  -d '{"type": "smoke-test"}'
```

You should receive a JSON response with a run ID and `status: "success"`.

### Step 2 — Check Prometheus metrics

Open the raw metrics endpoint to confirm counters are being emitted:

```bash
curl http://localhost:3001/metrics | grep scenario_runs
```

You should see `scenario_runs_total` and `scenario_run_duration_seconds_*` metric families.

You can also query Prometheus directly at http://localhost:9090 — use the expression browser to run:

```
sum by(type) (increase(scenario_runs_total[5m]))
```

### Step 3 — Open Grafana

1. Navigate to http://localhost:3200
2. Log in with `admin` / `admin` (or browse anonymously as Viewer)
3. Go to **Dashboards** and open **Signal Lab Dashboard**
4. The dashboard has four panels:
   - **Scenario Runs by Type** — counters broken down by scenario type
   - **Latency Distribution (p95)** — 95th-percentile run duration per type
   - **Error Rate** — failed scenario runs per second
   - **Logs** — live log stream from the backend container

Allow 1–2 scrape intervals (up to 30 s) for Prometheus data to appear.

### Step 4 — Explore Loki logs

In Grafana, open the **Explore** view (compass icon in the left sidebar) and select the **Loki** datasource. Run the query:

```
{app="backend"}
```

You should see structured JSON log lines from the backend service. Use label filters like `{app="backend", level="error"}` to narrow down.

### Step 5 — Check Sentry (optional)

If `SENTRY_DSN` is set in your `.env`, intentionally trigger an error scenario and then open your Sentry project dashboard to confirm the event was captured with full stack trace and context.

## Sentry Setup

1. Create a project in [sentry.io](https://sentry.io) (Node.js platform).
2. Copy the DSN from **Project Settings > Client Keys**.
3. Add it to your `.env`:

```
SENTRY_DSN=https://<key>@o<org>.ingest.sentry.io/<project-id>
```

4. Restart the backend: `docker compose restart backend`

The backend reads `SENTRY_DSN` at startup. If the variable is empty or absent, Sentry integration is silently disabled.

## Project Structure

```
signal-lab/
├── apps/
│   ├── backend/        # Node.js API (Dockerfile inside)
│   └── frontend/       # Next.js app (Dockerfile inside)
├── docker/
│   ├── grafana/
│   │   ├── dashboards/          # Provisioned dashboard JSON
│   │   └── provisioning/        # Datasource + dashboard providers
│   ├── loki/                    # Loki configuration
│   ├── prometheus/              # Prometheus scrape config
│   └── promtail/                # Promtail log shipping config
├── prisma/
│   └── schema.prisma            # Database schema
├── .env.example                 # Environment variable template
└── docker-compose.yml           # Full stack orchestration
```

## Database Migrations

Migrations run automatically on backend startup via `prisma migrate deploy`. To create a new migration during development:

```bash
docker compose exec backend npx prisma migrate dev --name <migration-name>
```
