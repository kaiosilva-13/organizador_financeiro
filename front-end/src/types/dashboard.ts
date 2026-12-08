/**
 * Contrato do resumo exibido na Visão Geral.
 *
 * O endpoint que alimenta estes dados é documentado em
 * `front-end/src/lib/dashboardApi.ts`:
 *
 * GET /dashboard/summary?accountId=:id
 *
 * Observação: o saldo disponível NÃO faz parte deste contrato. Ele continua
 * sendo obtido em `GET /accounts` e o card correspondente já está pronto.
 */
export type DashboardSummary = {
  /** Conta consultada; deve ser a mesma enviada em `accountId`. */
  accountId: string;
  /** Soma das receitas da conta no mês corrente. */
  income: number;
  /** Soma das despesas da conta no mês corrente. */
  expenses: number;
  /** `income - expenses`. */
  monthResult: number;
  /** Primeiro dia do período consultado, no formato `YYYY-MM-DD`. */
  periodStart: string;
  /** Último dia do período consultado, no formato `YYYY-MM-DD`. */
  periodEnd: string;
};

/**
 * Ponto do gráfico "Gastos por categoria".
 *
 * Os gráficos da Visão Geral são consolidados de TODAS as contas do usuário,
 * diferente dos cards de resumo, que continuam presos à conta selecionada.
 * O contrato completo está documentado em `lib/dashboardApi.ts`.
 */
export type CategoryExpensePoint = {
  /** Identificador da categoria; não é o id da movimentação. */
  categoryId: string;
  /** Nome exibido no eixo Y e no tooltip. */
  name: string;
  /** Cor hexadecimal da categoria, usada na barra. */
  color: string;
  /** Total gasto na categoria no mês consultado. */
  amount: number;
};

/**
 * Resposta do gráfico "Gastos por categoria".
 *
 * `month` usa o formato `YYYY-MM`. O backend deve devolver os valores já
 * agregados (`SUM` + `GROUP BY`) e ordenados do maior para o menor gasto.
 */
export type ExpensesByCategory = {
  /** Mês consultado, no formato `YYYY-MM`. */
  month: string;
  /** Primeiro dia do mês consultado, no formato `YYYY-MM-DD`. */
  periodStart: string;
  /** Último dia do mês consultado, no formato `YYYY-MM-DD`. */
  periodEnd: string;
  /** Soma de todas as despesas das categorias retornadas. */
  totalExpenses: number;
  /** Categorias com gasto no período; vazio quando não há despesas. */
  categories: CategoryExpensePoint[];
};

/**
 * Ponto do gráfico "Entradas e saídas por mês".
 *
 * `month` usa o formato `YYYY-MM`. Meses sem movimentação devem vir com
 * `income` e `expenses` iguais a zero para que a linha não tenha buracos.
 */
export type MonthlyCashflowPoint = {
  /** Mês no formato `YYYY-MM`, ordenado do mais antigo para o mais recente. */
  month: string;
  /** Total de receitas do mês, somando todas as contas. */
  income: number;
  /** Total de despesas do mês, somando todas as contas. */
  expenses: number;
  /** `income - expenses`. */
  net: number;
};

/**
 * Resposta do gráfico "Entradas e saídas por mês".
 *
 * O período é sempre o intervalo de meses solicitado (por padrão, os últimos
 * 12 meses, incluindo o mês atual).
 */
export type MonthlyCashflow = {
  /** Pontos mensais, do mês mais antigo para o mais recente. */
  months: MonthlyCashflowPoint[];
};
