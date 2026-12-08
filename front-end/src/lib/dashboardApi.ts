import type {
  DashboardSummary,
  ExpensesByCategory,
  MonthlyCashflow,
} from "../types/dashboard";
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
 * Enquanto a requisição está em andamento, os cards de receitas, despesas e
 * resultado do mês exibem skeleton; em caso de erro, ficam sem valor
 * ("Sem lançamentos").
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

/* ============================================================================
 * GRÁFICOS DA VISÃO GERAL — CONTRATO A SER IMPLEMENTADO PELO BACK-END
 * ============================================================================
 *
 * IMPORTANTE: diferente de `GET /dashboard/summary`, os dois endpoints abaixo
 * NÃO recebem `accountId`. A Visão Geral deve exibir o consolidado de TODAS as
 * contas financeiras do usuário autenticado. O `id_usuario` deve vir SEMPRE do
 * token JWT; nunca aceite um `userId` enviado pelo cliente.
 *
 * Os dois gráficos usam a tabela `movimentacao` como fonte de verdade. Não é
 * necessário criar tabela nova nem materialized view para o MVP. Se o volume
 * crescer, os índices sugeridos estão no comentário de cada endpoint.
 *
 * Padrão das respostas:
 * - `amount`, `income`, `expenses`, `net` e `totalExpenses` devem ser NÚMEROS
 *   no JSON. O driver do Postgres devolve `numeric` como string; converta com
 *   `Number(row.amount)` antes de responder.
 * - Categorias e meses sem movimentação: categorias vazias no gráfico de
 *   barras e meses preenchidos com zero no gráfico de linhas.
 * - Erros de autenticação devem continuar retornando 401; erros de validação,
 *   400. Não há 404 de conta porque o endpoint é consolidado.
 * ------------------------------------------------------------------------- */

/**
 * GET /dashboard/charts/expenses-by-category?month=YYYY-MM
 *
 * Resposta esperada (200):
 * {
 *   "month": "2026-12",
 *   "periodStart": "2026-12-01",
 *   "periodEnd": "2026-12-31",
 *   "totalExpenses": 2800.00,
 *   "categories": [
 *     {
 *       "categoryId": "4",
 *       "name": "Alimentação",
 *       "color": "#EA580C",
 *       "amount": 1200.00
 *     }
 *   ]
 * }
 *
 * Regras:
 * - `month` é opcional no query string; se ausente, usar o mês corrente no
 *   fuso `America/Sao_Paulo`.
 * - Filtrar `m.tipo = 'DESPESA'`, mas NÃO filtrar `id_conta_financeira`.
 * - Somar todas as contas do usuário do JWT:
 *
 *   SELECT
 *     c.id::text AS "categoryId",
 *     COALESCE(c.nome, 'Sem categoria') AS "name",
 *     COALESCE(c.cor, '#64748B') AS "color",
 *     SUM(m.valor) AS "amount"
 *   FROM movimentacao m
 *   LEFT JOIN categoria c ON c.id = m.id_categoria
 *   WHERE m.id_usuario = $1
 *     AND m.tipo = 'DESPESA'
 *     AND m.data_transacao >= $2::date
 *     AND m.data_transacao < ($3::date + INTERVAL '1 day')
 *   GROUP BY c.id, c.nome, c.cor
 *   ORDER BY SUM(m.valor) DESC;
 *
 * - `$2`/`$3` são o primeiro e o último dia do mês. O intervalo semiaberto
 *   funciona para DATE e TIMESTAMP e evita perder o último dia.
 * - `totalExpenses` deve ser a soma de TODAS as despesas do mês, inclusive as
 *   que o front-end pode agrupar visualmente em "Outros".
 * - Categorias sem gasto no mês não precisam ser retornadas.
 * - Índice recomendado (criar em migration nova):
 *
 *   CREATE INDEX idx_movimentacao_dashboard
 *   ON movimentacao (id_usuario, data_transacao)
 *   INCLUDE (tipo, valor, id_categoria);
 */
export async function fetchExpensesByCategory(
  month: string,
): Promise<ExpensesByCategory> {
  const query = new URLSearchParams({ month });
  const data = await request<ExpensesByCategory>(
    `/dashboard/charts/expenses-by-category?${query.toString()}`,
  );

  const categories = (Array.isArray(data.categories) ? data.categories : [])
    .map((item) => ({
      // Despesas sem categoria (categoria removida) não podem ser descartadas:
      // elas continuam somando no total do mês.
      categoryId: String(item.categoryId ?? "uncategorized"),
      name: item.name?.trim() || "Sem categoria",
      color: item.color || "#64748B",
      amount: toNumber(item.amount),
    }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const summedAmount = categories.reduce(
    (total, category) => total + category.amount,
    0,
  );
  const informedTotal = toNumber(data.totalExpenses);

  return {
    month: data.month ?? month,
    periodStart: data.periodStart ?? "",
    periodEnd: data.periodEnd ?? "",
    totalExpenses: informedTotal > 0 ? informedTotal : summedAmount,
    categories,
  };
}

/**
 * GET /dashboard/charts/monthly-cashflow?months=12
 *
 * Resposta esperada (200):
 * {
 *   "months": [
 *     { "month": "2026-01", "income": 4200.00, "expenses": 2800.00, "net": 1400.00 }
 *   ]
 * }
 *
 * Regras:
 * - `months` é opcional (padrão 12, limite sugerido de 1 a 24).
 * - O intervalo termina no mês corrente em `America/Sao_Paulo` e inclui o mês
 *   atual. Retornar os pontos do mais antigo para o mais recente.
 * - NÃO filtrar `id_conta_financeira`: o gráfico é consolidado de todas as
 *   contas do usuário do JWT.
 * - Meses sem movimentação devem ser retornados com zero. Use
 *   `generate_series` para não deixar buracos na série:
 *
 *   WITH months AS (
 *     SELECT generate_series(
 *       date_trunc('month', $2::date),
 *       date_trunc('month', $3::date),
 *       INTERVAL '1 month'
 *     )::date AS month_start
 *   )
 *   SELECT
 *     to_char(ms.month_start, 'YYYY-MM') AS "month",
 *     COALESCE(SUM(CASE WHEN m.tipo = 'RECEITA' THEN m.valor ELSE 0 END), 0) AS "income",
 *     COALESCE(SUM(CASE WHEN m.tipo = 'DESPESA' THEN m.valor ELSE 0 END), 0) AS "expenses"
 *   FROM months ms
 *   LEFT JOIN movimentacao m
 *     ON m.id_usuario = $1
 *    AND m.data_transacao >= ms.month_start
 *    AND m.data_transacao < ms.month_start + INTERVAL '1 month'
 *   GROUP BY ms.month_start
 *   ORDER BY ms.month_start;
 *
 * - `net` pode ser devolvido pelo backend ou calculado no front-end
 *   (`income - expenses`). O front-end normaliza os dois casos.
 * - Índice recomendado: o mesmo `idx_movimentacao_dashboard` do endpoint de
 *   categorias atende esta consulta.
 */
export async function fetchMonthlyCashflow(
  months = 12,
): Promise<MonthlyCashflow> {
  const safeMonths = Math.min(24, Math.max(1, Math.trunc(months)));
  const query = new URLSearchParams({ months: String(safeMonths) });
  const data = await request<MonthlyCashflow>(
    `/dashboard/charts/monthly-cashflow?${query.toString()}`,
  );

  const points = (Array.isArray(data.months) ? data.months : [])
    .map((point) => {
      const income = toNumber(point.income);
      const expenses = toNumber(point.expenses);

      return {
        month: String(point.month ?? ""),
        income,
        expenses,
        net: income - expenses,
      };
    })
    .filter((point) => /^\d{4}-(0[1-9]|1[0-2])$/.test(point.month))
    .sort((a, b) => a.month.localeCompare(b.month));

  return { months: points };
}
