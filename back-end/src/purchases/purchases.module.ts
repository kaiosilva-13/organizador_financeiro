import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContaFinanceira } from '../accounts/account.entity';
import { Categoria } from '../categories/category.entity';
import { GoalsModule } from '../goals/goals.module';
import { Movimentacao } from '../transactions/transaction.entity';
import { ControleCompra } from './purchase.entity';
import { PurchasesController } from './purchases.controller';
import { PurchasesService } from './purchases.service';
import { StorageModule } from 'src/storage/storage.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ControleCompra,
      Movimentacao,
      ContaFinanceira,
      Categoria,
    ]),
    GoalsModule,
    StorageModule,
  ],
  controllers: [PurchasesController],
  providers: [PurchasesService],
})
export class PurchasesModule {}
