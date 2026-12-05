import type { Account } from "../types/account";
import type { FinancialGoal } from "../types/goal";
import { roundCurrency } from "./transactions";
import { fetchTransactions } from "./transactionsApi";

const PAGE_SIZE = 100;

/**
 * Calcula quanto já foi gasto em uma meta.
 *
 * A versão local consulta as movimentações de despesa da categoria em todas as
 * contas do usuário e soma apenas os lançamentos dentro do período da meta.
 * Ela existe para manter o status "dentro/fora do limite" funcional enquanto o
 * endpoint de metas não está disponível.
 *
 * TODO [BACKEND]: Mover este cálculo para GET /api/goals. O servidor deve
 * devolver `valorJaGasto` pronto, somando as despesas da categoria entre
 * `dataInicio` e `dataFim`, preferencialmente em uma única consulta agregada.
 */
export async function fetchGoalSpentAmount(
  goal: Pick<FinancialGoal, "category" | "startDate" | "endDate">,
  accounts: Account[],
): Promise<number> {
  let total = 0;

  for (const account of accounts) {
    let page = 1;

    while (true) {
      const result = await fetchTransactions({
        accountId: account.id,
        filters: {
          search: "",
          startDate: goal.startDate,
          endDate: goal.endDate,
          minAmount: "",
          maxAmount: "",
          categoryId: goal.category.id,
        },
        page,
        limit: PAGE_SIZE,
      });

      total += result.items
        .filter((transaction) => transaction.type === "expense")
        .reduce((sum, transaction) => sum + transaction.amount, 0);

      if (page >= result.totalPages) {
        break;
      }

      page += 1;
    }
  }

  return roundCurrency(total);
}
