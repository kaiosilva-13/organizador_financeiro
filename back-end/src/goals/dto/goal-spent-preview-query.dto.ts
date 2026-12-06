import { Type } from 'class-transformer';
import { IsInt, Matches, Min } from 'class-validator';
import {
  DATE_MESSAGE,
  DATE_PATTERN,
} from '../../transactions/dto/create-transaction.dto';

export class GoalSpentPreviewQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId: number;

  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  startDate: string;

  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  endDate: string;
}
