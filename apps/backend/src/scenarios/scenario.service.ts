import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import * as Sentry from '@sentry/node';
import { PrismaService } from '../prisma/prisma.service';
import { MetricsService } from '../metrics/metrics.service';
import { RunScenarioDto, ScenarioType } from './scenario.dto';

export interface ScenarioRunRecord {
  id: string;
  type: string;
  status: string;
  duration: number | null;
  error: string | null;
  metadata: unknown;
  createdAt: Date;
}

interface SuccessResult {
  id: string;
  status: 'completed';
  duration: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

@Injectable()
export class ScenariosService {
  private readonly logger = new Logger(ScenariosService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricsService,
  ) {}

  async run(dto: RunScenarioDto): Promise<ScenarioRunRecord | SuccessResult> {
    const { type } = dto;

    switch (type) {
      case 'success':
        return this.runSuccess(type);
      case 'validation_error':
        return this.runValidationError(type);
      case 'system_error':
        return this.runSystemError(type);
      case 'slow_request':
        return this.runSlowRequest(type);
      case 'teapot':
        return this.runTeapot(type);
      default: {
        const _exhaustive: never = type;
        throw new BadRequestException(`Unknown scenario type: ${String(_exhaustive)}`);
      }
    }
  }

  async getRecentRuns(): Promise<ScenarioRunRecord[]> {
    return this.prisma.scenarioRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    }) as Promise<ScenarioRunRecord[]>;
  }

  private async runSuccess(type: ScenarioType): Promise<SuccessResult> {
    const startTime = Date.now();

    const record = await this.prisma.scenarioRun.create({
      data: { type, status: 'completed' },
    });

    const duration = Date.now() - startTime;

    this.metrics.incrementScenarioRuns(type, 'success');
    this.metrics.observeScenarioRunDuration(type, duration);

    this.logger.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: 'Scenario completed successfully',
        scenarioType: type,
        scenarioId: record.id,
        duration,
      }),
    );

    return { id: record.id, status: 'completed', duration };
  }

  private runValidationError(type: ScenarioType): never {
    this.metrics.incrementScenarioRuns(type, 'error');

    this.logger.warn(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'warn',
        message: 'Validation error scenario triggered',
        scenarioType: type,
        error: 'Validation failed: invalid input',
      }),
    );

    throw new BadRequestException('Validation failed: invalid input');
  }

  private async runSystemError(type: ScenarioType): Promise<never> {
    const startTime = Date.now();

    const record = await this.prisma.scenarioRun.create({
      data: { type, status: 'failed' },
    });

    const duration = Date.now() - startTime;
    const error = new Error('System error occurred during scenario execution');

    Sentry.captureException(error);
    this.metrics.incrementScenarioRuns(type, 'error');
    this.metrics.observeScenarioRunDuration(type, duration);

    this.logger.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        message: 'System error scenario triggered',
        scenarioType: type,
        scenarioId: record.id,
        duration,
        error: error.message,
      }),
    );

    throw new InternalServerErrorException('An internal server error occurred');
  }

  private async runSlowRequest(type: ScenarioType): Promise<SuccessResult> {
    const startTime = Date.now();
    const sleepDuration = randomBetween(2000, 5000);

    await sleep(sleepDuration);

    const record = await this.prisma.scenarioRun.create({
      data: { type, status: 'completed' },
    });

    const duration = Date.now() - startTime;

    this.metrics.incrementScenarioRuns(type, 'success');
    this.metrics.observeScenarioRunDuration(type, duration);

    this.logger.warn(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'warn',
        message: 'Slow scenario completed',
        scenarioType: type,
        scenarioId: record.id,
        duration,
        slow: true,
        sleepDuration,
      }),
    );

    return { id: record.id, status: 'completed', duration };
  }

  private async runTeapot(type: ScenarioType): Promise<never> {
    const startTime = Date.now();

    const record = await this.prisma.scenarioRun.create({
      data: {
        type,
        status: 'completed',
        metadata: { easter: true },
      },
    });

    const duration = Date.now() - startTime;

    this.metrics.incrementScenarioRuns(type, 'success');
    this.metrics.observeScenarioRunDuration(type, duration);

    this.logger.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: "I'm a teapot",
        scenarioType: type,
        scenarioId: record.id,
        duration,
      }),
    );

    throw new HttpException({ signal: 42, message: "I'm a teapot" }, 418);
  }
}
