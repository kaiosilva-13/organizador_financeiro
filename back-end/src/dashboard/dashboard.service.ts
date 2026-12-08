import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

const INCOME_TYPE = 'RECEITA';
const EXPENSE_TYPE = 'DESPESA';

/** A virada do mês segue o fuso do usuário, não o do servidor. */
const TIME_ZONE = 'America/Sao_Paulo';

const DEFAULT_CATEGORY_COLOR = '#64748B';

function toNumber(value: unknown): number {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Mês corrente em `America/Sao_Paulo`, no formato `YYYY-MM`. */
function getCurrentMonthKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;

  return `${year}-${month}`;
}

/** Soma (ou subtrai) meses de uma chave `YYYY-MM`. */
function addMonths(month: string, amount: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + amount, 1));

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Primeiro e último dia do mês, em `YYYY-MM-DD`. */
function getMonthPeriod(month: string) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  return {
    periodStart: `${month}-01`,
    periodEnd: `${month}-${String(lastDay).padStart(2, '0')}`,
  };
}

@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Receitas, despesas e resultado do mês corrente da conta selecionada.
   * O saldo disponível não faz parte deste resumo (vem de `GET /accounts`).
   */
  async getSummary(userId: number, accountId: number) {
    const [account] = (await this.dataSource.query(
      `SELECT id FROM conta_financeira WHERE id = $1 AND id_usuario = $2`,
      [accountId, userId],
    )) as Array<{ id: number }>;

    if (!account) {
      throw new NotFoundException('Conta não encontrada.');
    }

    const { periodStart, periodEnd } = getMonthPeriod(getCurrentMonthKey());

    // Intervalo semiaberto: não perde movimentações do último dia do mês,
    // mesmo que `data_transacao` (TIMESTAMP) tenha horário.
    const [row] = (await this.dataSource.query(
      `
        SELECT
          COALESCE(SUM(m.valor) FILTER (WHERE m.tipo = '${INCOME_TYPE}'), 0) AS income,
          COALESCE(SUM(m.valor) FILTER (WHERE m.tipo = '${EXPENSE_TYPE}'), 0) AS expenses
        FROM movimentacao m
        WHERE m.id_usuario = $1
          AND m.id_conta_financeira = $2
          AND m.data_transacao >= $3::date
          AND m.data_transacao < ($4::date + INTERVAL '1 day')
      `,
      [userId, accountId, periodStart, periodEnd],
    )) as Array<{ income: string; expenses: string }>;

    const income = roundCents(toNumber(row?.income));
    const expenses = roundCents(toNumber(row?.expenses));

    return {
      accountId: String(accountId),
      income,
      expenses,
      monthResult: roundCents(income - expenses),
      periodStart,
      periodEnd,
    };
  }

  /**
   * Gastos por categoria no mês informado (padrão: mês corrente),
   * consolidando TODAS as contas do usuário.
   */
  async getExpensesByCategory(userId: number, month?: string) {
    const selectedMonth = month ?? getCurrentMonthKey();
    const { periodStart, periodEnd } = getMonthPeriod(selectedMonth);

    const rows = (await this.dataSource.query(
      `
        SELECT
          c.id::text AS "categoryId",
          COALESCE(c.nome, 'Sem categoria') AS "name",
          COALESCE(c.cor, '${DEFAULT_CATEGORY_COLOR}') AS "color",
          SUM(m.valor) AS "amount"
        FROM movimentacao m
        LEFT JOIN categoria c ON c.id = m.id_categoria
        WHERE m.id_usuario = $1
          AND m.tipo = '${EXPENSE_TYPE}'
          AND m.data_transacao >= $2::date
          AND m.data_transacao < ($3::date + INTERVAL '1 day')
        GROUP BY c.id, c.nome, c.cor
        ORDER BY SUM(m.valor) DESC
      `,
      [userId, periodStart, periodEnd],
    )) as Array<{
      categoryId: string | null;
      name: string;
      color: string;
      amount: string;
    }>;

    const categories = rows.map((row) => ({
      categoryId: row.categoryId ?? 'uncategorized',
      name: row.name,
      color: row.color,
      amount: roundCents(toNumber(row.amount)),
    }));

    const totalExpenses = roundCents(
      categories.reduce((total, category) => total + category.amount, 0),
    );

    return {
      month: selectedMonth,
      periodStart,
      periodEnd,
      totalExpenses,
      categories,
    };
  }

  /**
   * Entradas e saídas por mês, do mais antigo ao mais recente, terminando no
   * mês corrente. Meses sem movimentação voltam zerados. Consolida todas as
   * contas do usuário.
   */
  async getMonthlyCashflow(userId: number, months = 12) {
    const currentMonth = getCurrentMonthKey();
    const firstMonth = addMonths(currentMonth, -(months - 1));

    const rows = (await this.dataSource.query(
      `
        WITH months AS (
          SELECT generate_series(
            date_trunc('month', $2::date),
            date_trunc('month', $3::date),
            INTERVAL '1 month'
          )::date AS month_start
        )
        SELECT
          to_char(ms.month_start, 'YYYY-MM') AS "month",
          COALESCE(SUM(CASE WHEN m.tipo = '${INCOME_TYPE}' THEN m.valor ELSE 0 END), 0) AS "income",
          COALESCE(SUM(CASE WHEN m.tipo = '${EXPENSE_TYPE}' THEN m.valor ELSE 0 END), 0) AS "expenses"
        FROM months ms
        LEFT JOIN movimentacao m
          ON m.id_usuario = $1
         AND m.data_transacao >= ms.month_start
         AND m.data_transacao < ms.month_start + INTERVAL '1 month'
        GROUP BY ms.month_start
        ORDER BY ms.month_start
      `,
      [userId, `${firstMonth}-01`, `${currentMonth}-01`],
    )) as Array<{ month: string; income: string; expenses: string }>;

    return {
      months: rows.map((row) => {
        const income = roundCents(toNumber(row.income));
        const expenses = roundCents(toNumber(row.expenses));

        return {
          month: row.month,
          income,
          expenses,
          net: roundCents(income - expenses),
        };
      }),
    };
  }
}