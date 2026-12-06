import type { TransactionCategory } from "./transaction";

/**
 * Modelos da seção de Metas Financeiras.
 *
 * `spentAmount` representa o campo `valor_gasto` (valor já gasto) devolvido por
 * `GET /api/goals`: a soma das despesas da categoria entre `startDate` e
 * `endDate`, calculada e mantida pelo servidor. As datas trafegam como
 * `YYYY-MM-DD` para não sofrerem deslocamento de fuso horário entre o
 * navegador e o banco de dados.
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
