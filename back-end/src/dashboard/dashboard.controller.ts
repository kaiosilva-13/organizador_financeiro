import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';
import { DashboardSummaryQueryDto } from './dto/dashboard-summary-query.dto';
import { ExpensesByCategoryQueryDto } from './dto/expenses-by-category-query.dto';
import { MonthlyCashflowQueryDto } from './dto/monthly-cashflow-query.dto';

interface AuthenticatedRequest extends Request {
  user: {
    id: number;
  };
}

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /** Receitas, despesas e resultado do mês da conta selecionada. */
  @Get('summary')
  summary(
    @Req() req: AuthenticatedRequest,
    @Query() query: DashboardSummaryQueryDto,
  ) {
    return this.dashboardService.getSummary(req.user.id, query.accountId);
  }

  /** Gastos por categoria no mês, consolidado de todas as contas. */
  @Get('charts/expenses-by-category')
  expensesByCategory(
    @Req() req: AuthenticatedRequest,
    @Query() query: ExpensesByCategoryQueryDto,
  ) {
    return this.dashboardService.getExpensesByCategory(
      req.user.id,
      query.month,
    );
  }

  /** Entradas e saídas por mês, consolidado de todas as contas. */
  @Get('charts/monthly-cashflow')
  monthlyCashflow(
    @Req() req: AuthenticatedRequest,
    @Query() query: MonthlyCashflowQueryDto,
  ) {
    return this.dashboardService.getMonthlyCashflow(req.user.id, query.months);
  }
}