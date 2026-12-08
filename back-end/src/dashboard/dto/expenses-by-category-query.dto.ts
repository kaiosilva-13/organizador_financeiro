import { IsOptional, Matches } from 'class-validator';

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
export const MONTH_MESSAGE = 'O mês deve estar no formato YYYY-MM.';

export class ExpensesByCategoryQueryDto {
  /** Mês consultado (`YYYY-MM`). Se ausente, usa o mês corrente. */
  @IsOptional()
  @Matches(MONTH_PATTERN, { message: MONTH_MESSAGE })
  month?: string;
}