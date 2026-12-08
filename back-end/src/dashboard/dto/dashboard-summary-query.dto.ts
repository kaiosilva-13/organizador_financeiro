import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class DashboardSummaryQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  accountId: number;
}