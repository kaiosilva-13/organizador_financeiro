import { CreateGoalDto } from './create-goal.dto';

/**
 * `PUT /goals/:id` recebe o formulário completo (o mesmo do cadastro), então as
 * regras de validação são idênticas.
 */
export class UpdateGoalDto extends CreateGoalDto {}
