import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from '../categories/category.entity';
import { MetaFinanceira } from './goal.entity';
import { GoalsController } from './goals.controller';
import { GoalsService } from './goals.service';

@Module({
  imports: [TypeOrmModule.forFeature([MetaFinanceira, Categoria])],
  controllers: [GoalsController],
  providers: [GoalsService],
  // Exportado para que Movimentações, Gastos Fixos, Compras e Contas possam
  // atualizar o `valor_gasto` das metas quando uma despesa muda.
  exports: [GoalsService],
})
export class GoalsModule {}
