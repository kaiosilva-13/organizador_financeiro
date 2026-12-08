import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

// Usa apenas o `DataSource` (disponível globalmente via TypeOrmModule.forRoot)
// para executar as consultas de agregação sobre `movimentacao`.
@Module({
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}