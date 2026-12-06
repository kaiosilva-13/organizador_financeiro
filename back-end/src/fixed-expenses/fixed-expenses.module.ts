import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StorageModule } from '../storage/storage.module';
import { ContaFinanceira } from '../accounts/account.entity';
import { Categoria } from '../categories/category.entity';
import { GoalsModule } from '../goals/goals.module';
import { Movimentacao } from '../transactions/transaction.entity';
import { FixedExpensesController } from './fixed-expenses.controller';
import { FixedExpensesService } from './fixed-expenses.service';
import { GastoFixo } from './fixed-expense.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      GastoFixo,
      Movimentacao,
      ContaFinanceira,
      StorageModule,
      Categoria,
    ]),
    GoalsModule,
    StorageModule,
  ],
  controllers: [FixedExpensesController],
  providers: [FixedExpensesService],
})
export class FixedExpensesModule {}
