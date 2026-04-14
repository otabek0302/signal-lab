import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type ScenarioType =
  | 'success'
  | 'validation_error'
  | 'system_error'
  | 'slow_request'
  | 'teapot';

const SCENARIO_TYPES: readonly ScenarioType[] = [
  'success',
  'validation_error',
  'system_error',
  'slow_request',
  'teapot',
] as const;

export class RunScenarioDto {
  @ApiProperty({
    enum: SCENARIO_TYPES,
    description: 'The scenario type to run',
  })
  @IsEnum(SCENARIO_TYPES)
  type!: ScenarioType;

  @ApiPropertyOptional({
    description: 'Optional name for the scenario run',
  })
  @IsOptional()
  @IsString()
  name?: string;
}
