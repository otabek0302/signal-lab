import { Injectable } from '@nestjs/common';
import {
  Registry,
  Counter,
  Histogram,
  collectDefaultMetrics,
} from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly registry: Registry;
  private readonly scenarioRunsTotal: Counter<string>;
  private readonly scenarioRunDurationSeconds: Histogram<string>;
  private readonly httpRequestsTotal: Counter<string>;

  constructor() {
    this.registry = new Registry();

    collectDefaultMetrics({ register: this.registry });

    this.scenarioRunsTotal = new Counter({
      name: 'scenario_runs_total',
      help: 'Total number of scenario runs',
      labelNames: ['type', 'status'],
      registers: [this.registry],
    });

    this.scenarioRunDurationSeconds = new Histogram({
      name: 'scenario_run_duration_seconds',
      help: 'Duration of scenario runs in seconds',
      labelNames: ['type'],
      buckets: [0.1, 0.5, 1, 2, 5, 10],
      registers: [this.registry],
    });

    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'path', 'status_code'],
      registers: [this.registry],
    });
  }

  incrementScenarioRuns(type: string, status: string): void {
    this.scenarioRunsTotal.labels(type, status).inc();
  }

  observeScenarioRunDuration(type: string, durationMs: number): void {
    this.scenarioRunDurationSeconds.labels(type).observe(durationMs / 1000);
  }

  incrementHttpRequests(
    method: string,
    path: string,
    statusCode: string,
  ): void {
    this.httpRequestsTotal.labels(method, path, statusCode).inc();
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  getContentType(): string {
    return this.registry.contentType;
  }
}
