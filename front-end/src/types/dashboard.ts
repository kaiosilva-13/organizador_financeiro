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
