import type { DashboardSummary } from "../types/dashboard";
import { API_URL } from "../services/api";

/**
 * Chamadas do resumo da Visão Geral ao back-end (autenticadas).
 *
 * ============================================================================
 * CONTRATO A SER IMPLEMENTADO PELA EQUIPE DE BACK-END
 * ============================================================================
 *
 * GET /dashboard/summary?accountId=:id
 *
 * Resposta esperada (200):
 * {
 *   "accountId": "123",
 *   "income": 4200.00,
 *   "expenses": 2800.00,
 *   "monthResult": 1400.00,
 *   "periodStart": "2026-12-01",
 *   "periodEnd": "2026-12-31"
 * }
 *
 * Regras:
 * - `accountId` é obrigatório e deve pertencer ao usuário do token JWT.
 *   Se a conta não existir ou for de outro usuário, responder 404.
 * - `income`: SUM(movimentacao.valor) WHERE tipo = 'RECEITA', filtrando por
 *   id_usuario, id_conta_financeira e pelo mês corrente.
 * - `expenses`: SUM(movimentacao.valor) WHERE tipo = 'DESPESA', com os mesmos
 *   filtros.
 * - O "mês corrente" deve ser calculado no back-end. Recomenda-se usar o fuso
 *   `America/Sao_Paulo` para coincidir com a virada do mês do usuário.
 *   Exemplo de recorte no Postgres (ajuste o fuso conforme a coluna
 *   `data_transacao` e a sessão do banco):
 *     data_transacao >= date_trunc('month', CURRENT_DATE)
 *     AND data_transacao <  date_trunc('month', CURRENT_DATE) + interval '1 month'
 * - `monthResult`: `income - expenses`.
 * - `periodStart` / `periodEnd`: limites do mês consultado em `YYYY-MM-DD`.
 * - Retornar números (não strings) e `0` quando não houver movimentações.
 *   O front-end usa `null` apenas para "ainda não carregado/erro"; `0` é um
 *   resultado válido e aparece como "R$ 0,00".
 * - O saldo disponível NÃO faz parte deste contrato. Ele continua vindo de
 *   `GET /accounts` (`conta_financeira.saldo_atual`) e o card já está pronto.
 *
 * Enquanto o endpoint não existir, a Visão Geral mantém os cards de receitas,
 * despesas e resultado do mês sem valor ("Sem lançamentos").
 */

async function request<T>(path: string): Promise<T> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.replace("/login");
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) {
    localStorage.removeItem("access_token");
    window.location.replace("/login");
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const message = Array.isArray(errorData?.message)
      ? errorData.message.join(" ")
      : errorData?.message;

    throw new Error(
      message || "Não foi possível carregar o resumo da visão geral.",
    );
  }

  return response.json() as Promise<T>;
}

/**
 * Converte valores numéricos da API (o Postgres devolve `numeric` como string)
 * em `number`. Campos ausentes ou inválidos viram `0` para não exibir `NaN`.
 */
function toNumber(value: unknown): number {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

export async function fetchDashboardSummary(
  accountId: string,
): Promise<DashboardSummary> {
  const query = new URLSearchParams({ accountId });
  const data = await request<DashboardSummary>(
    `/dashboard/summary?${query.toString()}`,
  );

  return {
    accountId: String(data.accountId ?? accountId),
    income: toNumber(data.income),
    expenses: toNumber(data.expenses),
    monthResult: toNumber(data.monthResult),
    periodStart: data.periodStart,
    periodEnd: data.periodEnd,
  };
}
