# Signal Lab — Submission Checklist

---

## Репозиторий

- **URL**: `https://github.com/<your-username>/signal-lab`
- **Ветка**: `main`
- **Время работы** (приблизительно): `~7 часов`

---

## Запуск

```bash
# Команда запуска:
cp .env.example .env
docker compose up -d

# Команда проверки:
curl http://localhost:3001/api/health

# Команда остановки:
docker compose down
```

**Предусловия**: Docker Desktop 24+, Git

---

## Стек — подтверждение использования

| Технология | Используется? | Где посмотреть |
|-----------|:------------:|----------------|
| Next.js (App Router) | ✅ | `apps/frontend/src/app/` |
| shadcn/ui | ✅ | `apps/frontend/src/components/ui/` |
| Tailwind CSS | ✅ | `apps/frontend/src/app/globals.css`, все компоненты |
| TanStack Query | ✅ | `apps/frontend/src/components/run-history.tsx`, `scenario-form.tsx` |
| React Hook Form | ✅ | `apps/frontend/src/components/scenario-form.tsx` |
| NestJS | ✅ | `apps/backend/src/` |
| PostgreSQL | ✅ | `docker-compose.yml` (postgres service) |
| Prisma | ✅ | `apps/backend/prisma/schema.prisma` |
| Sentry | ✅ | `apps/backend/src/main.ts`, `scenario.service.ts` |
| Prometheus | ✅ | `apps/backend/src/metrics/`, `docker/prometheus/` |
| Grafana | ✅ | `docker/grafana/` (provisioned dashboard) |
| Loki | ✅ | `docker/loki/`, `docker/promtail/` |

---

## Observability Verification

| Сигнал | Как воспроизвести | Где посмотреть результат |
|--------|-------------------|------------------------|
| Prometheus metric | Запустить любой сценарий из UI | `http://localhost:3001/metrics` — найти `scenario_runs_total` |
| Grafana dashboard | Запустить несколько сценариев | `http://localhost:3200` — панель "Signal Lab Dashboard" |
| Loki log | Запустить любой сценарий | Grafana → Explore → Loki → `{container=~".*backend.*"}` |
| Sentry exception | Запустить "System Error" сценарий | Sentry project dashboard — новый exception |

---

## Cursor AI Layer

### Custom Skills

| # | Skill name | Назначение |
|---|-----------|-----------|
| 1 | `observability-skill` | Добавление метрик, логов, Sentry к новым endpoint'ам |
| 2 | `nestjs-endpoint` | Scaffold нового NestJS endpoint по шаблону проекта |
| 3 | `prisma-workflow` | Безопасные изменения Prisma schema с миграциями |
| 4 | `signal-lab-orchestrator` | PRD executor с 7 фазами, fast/default model routing |

### Commands

| # | Command | Что делает |
|---|---------|-----------|
| 1 | `/add-endpoint` | Scaffold нового NestJS endpoint с observability |
| 2 | `/check-obs` | Проверка observability по всем сервисам |
| 3 | `/run-prd` | Запуск orchestrator с PRD файлом |

### Hooks

| # | Hook | Какую проблему решает |
|---|------|----------------------|
| 1 | `after-schema-change` | Напоминание о миграции после изменения schema.prisma |
| 2 | `after-new-endpoint` | Проверка observability для нового endpoint |

### Rules

| # | Rule file | Что фиксирует |
|---|----------|---------------|
| 1 | `stack-constraints.mdc` | Запрещённые библиотеки (Redux, SWR, TypeORM, raw SQL) |
| 2 | `observability-conventions.mdc` | Naming метрик, JSON log format, Sentry policy |
| 3 | `prisma-patterns.mdc` | Работа с Prisma: паттерны и антипаттерны |
| 4 | `frontend-patterns.mdc` | TanStack Query, RHF, shadcn-only UI |
| 5 | `error-handling.mdc` | Обработка ошибок на backend и frontend |

### Marketplace Skills

| # | Skill | Зачем подключён |
|---|-------|----------------|
| 1 | `nestjs-best-practices` | NestJS модули, DI, interceptors — ядро backend'а |
| 2 | `prisma-orm` | Schema design, миграции, query patterns |
| 3 | `next-best-practices` | App Router, Server/Client Components |
| 4 | `shadcn-ui` | Компоненты, кастомизация, доступность |
| 5 | `tailwind-v4-shadcn` | Tailwind + shadcn интеграция |
| 6 | `docker-expert` | Multi-service Compose, health checks, volumes |
| 7 | `postgresql-table-design` | Schema design и индексирование |

**Что закрыли custom skills, чего нет в marketplace:**
- `observability-skill` — специфика этого проекта: naming `scenario_runs_total`, формат JSON логов с `scenarioType/scenarioId`, Sentry только для `system_error`
- `nestjs-endpoint` — шаблон точно под структуру этого проекта (scenarios/, metrics/, prisma/ директории)
- `signal-lab-orchestrator` — PRD executor адаптирован под Signal Lab: использует конкретные skills, знает архитектуру проекта

---

## Orchestrator

- **Путь к skill**: `.cursor/skills/signal-lab-orchestrator/SKILL.md`
- **Путь к context file** (пример): `.execution/2026-04-15-14-30/context.json`
- **Сколько фаз**: 7 (analysis → codebase scan → planning → decomposition → implementation → review → report)
- **Какие задачи для fast model**: добавление поля в schema, создание DTO, простой endpoint, добавление метрики/лога, UI компонент без сложной логики (~80% задач)
- **Поддерживает resume**: да — повторный запуск читает context.json и пропускает completed фазы

---

## Что не успел и что сделал бы первым при +4 часах

- E2E тесты через Playwright (verification walkthrough)
- Seed для демо-данных в Grafana сразу при старте
- `slow_request` progress indicator в UI
- Alerts в Grafana (error rate threshold)

---

## Вопросы для защиты (подготовься)

1. Почему именно такая декомпозиция skills? — каждый skill закрывает конкретный workflow, не пересекается с другими
2. Какие задачи подходят для малой модели? — atomics: добавить поле, DTO, метрику; не подходят: архитектурные решения, multi-system интеграции
3. Какие marketplace skills подключил, а какие заменил custom? — marketplace даёт общий NestJS/Prisma/Next.js контекст; custom skills — специфику этого проекта
4. Какие hooks реально снижают ошибки? — `after-schema-change` предотвращает runtime ошибки из-за несинхронизированной schema; `after-new-endpoint` предотвращает blind spots в Grafana
5. Как orchestrator экономит контекст? — main чат тратит ~15k токенов на координацию; каждый subagent получает только свою задачу и нужные файлы, а не всю историю чата
