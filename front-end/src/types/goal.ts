import type { TransactionCategory } from "./transaction";

/**
 * Modelos da seção de Metas Financeiras.
 *
 * `spentAmount` representa o campo `valorJaGasto` que será devolvido pela API.
 * As datas trafegam como `YYYY-MM-DD` para não sofrerem deslocamento de fuso
 * horário entre o navegador e o banco de dados.
 *
 * TODO [BACKEND]: Expor GET /api/goals retornando as metas do usuário já com
 * `valorJaGasto` calculado pela soma das despesas da categoria entre
 * `dataInicio` e `dataFim`.
 */
export type FinancialGoal = {
  id: string;
  title: string;
  maxAmount: number;
  category: TransactionCategory;
  /** Data inicial da vigência no formato `YYYY-MM-DD`. */
  startDate: string;
  /** Data final da vigência no formato `YYYY-MM-DD`. */
  endDate: string;
  /** Soma das despesas da categoria dentro do período da meta. */
  spentAmount: number;
};

/** Dados enviados pelo formulário antes da criação/atualização da meta. */
export type GoalFormInput = {
  title: string;
  maxAmount: number;
  categoryId: string;
  startDate: string;
  endDate: string;
};

/** Dados mínimos para calcular a prévia do valor já gasto de uma meta. */
export type GoalSpentPreviewInput = Pick<
  GoalFormInput,
  "categoryId" | "startDate" | "endDate"
>;
