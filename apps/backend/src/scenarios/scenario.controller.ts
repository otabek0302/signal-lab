import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { ScenariosService } from './scenario.service';
import { RunScenarioDto } from './scenario.dto';

@ApiTags('scenarios')
@Controller('scenarios')
export class ScenariosController {
  constructor(private readonly scenariosService: ScenariosService) {}

  @Post('run')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Run a scenario' })
  @ApiBody({ type: RunScenarioDto })
  @ApiResponse({ status: 200, description: 'Scenario completed successfully' })
  @ApiResponse({ status: 400, description: 'Validation error scenario' })
  @ApiResponse({ status: 418, description: "I'm a teapot scenario" })
  @ApiResponse({ status: 500, description: 'System error scenario' })
  async run(@Body() dto: RunScenarioDto): Promise<unknown> {
    try {
      return await this.scenariosService.run(dto);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw error;
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get last 20 scenario runs' })
  @ApiResponse({ status: 200, description: 'List of recent scenario runs' })
  async findAll(): Promise<unknown[]> {
    return this.scenariosService.getRecentRuns();
  }
}
