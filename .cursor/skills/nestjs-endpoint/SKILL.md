---
name: nestjs-endpoint
description: Scaffold a complete NestJS domain — module, service, controller, DTO — following Signal Lab patterns
---

# NestJS Endpoint Skill

## When to Use

Invoke this skill when:
- Adding a brand-new domain to the backend (e.g., `reports`, `users`, `jobs`)
- Extending an existing module with a new controller route
- You need the correct file structure and DI wiring for a NestJS feature module

Do NOT use this skill for small changes to existing endpoints (add a field to a DTO, update a query). This skill creates the full domain scaffold.

---

## Step-by-Step Instructions

### Step 1 — Create the Module File

File: `apps/backend/src/<domain>/<domain>.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { <Domain>Controller } from './<domain>.controller';
import { <Domain>Service } from './<domain>.service';

@Module({
  controllers: [<Domain>Controller],
  providers: [<Domain>Service],
  // PrismaModule is global — no need to import here
  // MetricsModule: import if your service needs MetricsService
})
export class <Domain>Module {}
```

Replace `<Domain>` with PascalCase (e.g., `Reports`) and `<domain>` with kebab-case (e.g., `reports`).

---

### Step 2 — Create the DTO File

File: `apps/backend/src/<domain>/<domain>.dto.ts`

DTOs use `class-validator` decorators. The `ValidationPipe` (already configured globally in `main.ts`) handles 400 responses automatically.

```typescript
import { IsString, IsOptional, IsEnum, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Example: create DTO
export class Create<Domain>Dto {
  @ApiProperty({ description: 'Name of the resource', example: 'my-resource' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({ description: 'Optional description' })
  @IsOptional()
  @IsString()
  description?: string;
}

// Example: enum DTO
export type ResourceType = 'type_a' | 'type_b';
const RESOURCE_TYPES: readonly ResourceType[] = ['type_a', 'type_b'] as const;

export class Run<Domain>Dto {
  @ApiProperty({ enum: RESOURCE_TYPES, description: 'Resource type to process' })
  @IsEnum(RESOURCE_TYPES)
  type!: ResourceType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  label?: string;
}
```

Rules:
- Use `!` (definite assignment) for required fields
- Use `?` for optional fields, always decorated with `@IsOptional()`
- Never use `any` — type everything explicitly
- Add `@ApiProperty` to every field for Swagger docs

---

### Step 3 — Create the Service

File: `apps/backend/src/<domain>/<domain>.service.ts`

```typescript
import { Injectable, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MetricsService } from '../metrics/metrics.service';
import { Create<Domain>Dto } from './<domain>.dto';

// Define return types explicitly — never use `any`
interface <Domain>Record {
  id: string;
  name: string;
  createdAt: Date;
}

@Injectable()
export class <Domain>Service {
  private readonly logger = new Logger(<Domain>Service.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricsService,
  ) {}

  async create(dto: Create<Domain>Dto): Promise<<Domain>Record> {
    const startTime = Date.now();

    try {
      // Use Prisma via injected service — never instantiate PrismaClient directly
      const record = await this.prisma.<model>.create({
        data: {
          name: dto.name,
          description: dto.description ?? null,
        },
      });

      const duration = Date.now() - startTime;

      // Metrics — increment counter
      this.metrics.incrementScenarioRuns('<domain>_create', 'success');
      // Metrics — observe histogram
      this.metrics.observeScenarioRunDuration('<domain>_create', duration);

      // Structured JSON log — required for every outcome
      this.logger.log(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'info',
          message: '<Domain> created successfully',
          context: '<Domain>Service',
          resourceId: record.id,
          duration,
          error: null,
        }),
      );

      return record as <Domain>Record;
    } catch (e) {
      const duration = Date.now() - startTime;
      const errorMessage = e instanceof Error ? e.message : String(e);

      this.logger.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'error',
          message: 'Failed to create <Domain>',
          context: '<Domain>Service',
          duration,
          error: errorMessage,
        }),
      );

      // Only throw InternalServerErrorException for unexpected errors.
      // For validation failures, throw BadRequestException.
      throw new InternalServerErrorException('Failed to create resource');
    }
  }

  async findAll(): Promise<<Domain>Record[]> {
    return this.prisma.<model>.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    }) as Promise<<Domain>Record[]>;
  }
}
```

Rules:
- Always inject `PrismaService` and `MetricsService` — never instantiate directly
- Define interfaces for return types — no `any`, no `unknown` without narrowing
- Log on every code path: success, warn, error
- Keep methods under 50 lines — extract helpers if needed

---

### Step 4 — Create the Controller

File: `apps/backend/src/<domain>/<domain>.controller.ts`

```typescript
import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { <Domain>Service } from './<domain>.service';
import { Create<Domain>Dto } from './<domain>.dto';

@ApiTags('<domain>')
@Controller('<domain>')
export class <Domain>Controller {
  constructor(private readonly <domain>Service: <Domain>Service) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new <domain> resource' })
  @ApiBody({ type: Create<Domain>Dto })
  @ApiResponse({ status: 201, description: '<Domain> created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async create(@Body() dto: Create<Domain>Dto): Promise<unknown> {
    return this.<domain>Service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all <domain> resources' })
  @ApiResponse({ status: 200, description: 'List of <domain> resources' })
  async findAll(): Promise<unknown[]> {
    return this.<domain>Service.findAll();
  }
}
```

Rules:
- Every method needs `@ApiOperation`, `@ApiBody` (for POST/PUT), and `@ApiResponse` for each status
- Use `@HttpCode` explicitly — do not rely on framework defaults
- Controllers only delegate to services — no business logic in controllers
- The `GlobalExceptionFilter` (configured in `main.ts`) catches all unhandled exceptions

---

### Step 5 — Register Module in AppModule

File: `apps/backend/src/app.module.ts`

```typescript
import { <Domain>Module } from './<domain>/<domain>.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    ScenariosModule,
    MetricsModule,
    HealthModule,
    <Domain>Module,   // ← add here
  ],
})
export class AppModule {}
```

---

### Step 6 — Add Observability

After the scaffold is in place, follow the `@observability-skill` for:
- Adding metric increment + histogram observation
- Adding JSON structured logs at every outcome
- Adding Sentry capture for unhandled server errors (if applicable)

See `.cursor/skills/observability-skill/SKILL.md` for full instructions.

---

### Step 7 — Verify the Endpoint

```bash
# Start the backend
docker compose up backend --build

# Test the POST endpoint
curl -X POST http://localhost:3001/api/<domain> \
  -H "Content-Type: application/json" \
  -d '{"name": "test-resource"}'

# Test the GET endpoint
curl http://localhost:3001/api/<domain>

# Check Swagger docs
open http://localhost:3001/api/docs
```

---

## Complete File Structure

After following this skill, you should have:

```
apps/backend/src/<domain>/
  <domain>.module.ts       ← NestJS module, wires DI
  <domain>.service.ts      ← Business logic, Prisma queries, metrics, logs
  <domain>.controller.ts   ← HTTP layer, Swagger decorators
  <domain>.dto.ts          ← Input validation with class-validator
```

And `app.module.ts` updated with the new import.

---

## Checklist

Before marking the endpoint complete:

- [ ] Module file created with correct controller and provider wiring
- [ ] DTO uses `class-validator` decorators on every field
- [ ] DTO has `@ApiProperty` on every field for Swagger
- [ ] Service has `Logger` instance and logs at every code path
- [ ] Service injects `PrismaService` and `MetricsService` via constructor
- [ ] Service uses Prisma via `this.prisma.<model>` — no raw SQL, no direct client
- [ ] Controller has `@ApiTags`, `@ApiOperation`, `@ApiResponse` on every route
- [ ] Module registered in `AppModule`
- [ ] Observability added (reference `@observability-skill`)
- [ ] `GET /api/docs` shows the new endpoint in Swagger UI
- [ ] No `any` TypeScript type anywhere in the new files
- [ ] Functions under 50 lines, files under 800 lines
