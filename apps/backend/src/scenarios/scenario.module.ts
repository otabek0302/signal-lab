import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { MetricsModule } from '../metrics/metrics.module';
import { ScenariosService } from './scenario.service';
import { ScenariosController } from './scenario.controller';

@Module({
  imports: [PrismaModule, MetricsModule],
  controllers: [ScenariosController],
  providers: [ScenariosService],
  exports: [ScenariosService],
})
export class ScenariosModule {}
