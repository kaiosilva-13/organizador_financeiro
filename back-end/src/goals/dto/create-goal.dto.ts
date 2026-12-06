import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DATE_MESSAGE,
  DATE_PATTERN,
} from '../../transactions/dto/create-transaction.dto';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateGoalDto {
  @Transform(trim)
  @IsString({ message: 'Informe o título da meta.' })
  @IsNotEmpty({ message: 'Informe o título da meta.' })
  @MaxLength(150, { message: 'O título deve ter no máximo 150 caracteres.' })
  title: string;

  /** Valor máximo a ser gasto na categoria durante o período. */
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Informe um valor válido.' })
  @IsPositive({ message: 'Informe um valor maior que zero.' })
  @Max(99999999.99, { message: 'O valor máximo permitido é 99.999.999,99.' })
  maxAmount: number;

  @Type(() => Number)
  @IsInt({ message: 'Selecione uma categoria para a meta.' })
  @Min(1, { message: 'Selecione uma categoria para a meta.' })
  categoryId: number;

  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  startDate: string;

  @Matches(DATE_PATTERN, { message: DATE_MESSAGE })
  endDate: string;
}
