import { useCallback, useEffect, useState } from "react";

import {
  fetchExpensesByCategory,
  fetchMonthlyCashflow,
} from "../lib/dashboardApi";
import {
  DASHBOARD_CASHFLOW_MONTHS,
  isValidMonthKey,
} from "../lib/dashboardCharts";
import type {
  ExpensesByCategory,
  MonthlyCashflow,
} from "../types/dashboard";

type ChartRequestState<T> = {
  data: T | null;
  isLoading: boolean;
  error: string | null;
};

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Carrega os dois gráficos da Visão Geral.
 *
 * Os gráficos são independentes entre si e também são independentes da conta
 * selecionada: ambos devem trazer o consolidado de todas as contas do usuário.
 * Por isso o hook não recebe `accountId` — apenas o mês do gráfico de
 * categorias. O contrato dos endpoints está em `lib/dashboardApi.ts`.
 */
export function useDashboardCharts(selectedMonth: string) {
  const [expensesState, setExpensesState] = useState<
    ChartRequestState<ExpensesByCategory>
  >({
    data: null,
    isLoading: true,
    error: null,
  });
  const [cashflowState, setCashflowState] = useState<
    ChartRequestState<MonthlyCashflow>
  >({
    data: null,
    isLoading: true,
    error: null,
  });

  const [expensesRefreshKey, setExpensesRefreshKey] = useState(0);
  const [cashflowRefreshKey, setCashflowRefreshKey] = useState(0);

  useEffect(() => {
    if (!isValidMonthKey(selectedMonth)) {
      return;
    }

    let isCurrent = true;

    async function loadExpenses() {
      setExpensesState({ data: null, isLoading: true, error: null });

      try {
        const data = await fetchExpensesByCategory(selectedMonth);

        if (isCurrent) {
          setExpensesState({ data, isLoading: false, error: null });
        }
      } catch (error) {
        if (isCurrent) {
          setExpensesState({
            data: null,
            isLoading: false,
            error: errorMessage(
              error,
              "Não foi possível carregar os gastos por categoria.",
            ),
          });
        }
      }
    }

    loadExpenses();

    return () => {
      isCurrent = false;
    };
  }, [selectedMonth, expensesRefreshKey]);

  useEffect(() => {
    let isCurrent = true;

    async function loadCashflow() {
      setCashflowState({ data: null, isLoading: true, error: null });

      try {
        const data = await fetchMonthlyCashflow(DASHBOARD_CASHFLOW_MONTHS);

        if (isCurrent) {
          setCashflowState({ data, isLoading: false, error: null });
        }
      } catch (error) {
        if (isCurrent) {
          setCashflowState({
            data: null,
            isLoading: false,
            error: errorMessage(
              error,
              "Não foi possível carregar as entradas e saídas.",
            ),
          });
        }
      }
    }

    loadCashflow();

    return () => {
      isCurrent = false;
    };
  }, [cashflowRefreshKey]);

  const refreshExpenses = useCallback(() => {
    setExpensesRefreshKey((current) => current + 1);
  }, []);

  const refreshCashflow = useCallback(() => {
    setCashflowRefreshKey((current) => current + 1);
  }, []);

  return {
    expenses: expensesState,
    cashflow: cashflowState,
    refreshExpenses,
    refreshCashflow,
  };
}
