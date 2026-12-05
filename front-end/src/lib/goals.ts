import type { FinancialGoal } from "../types/goal";

/** Gera um identificador local enquanto POST /api/goals não está disponível. */
export function createGoalId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `goal-${crypto.randomUUID()}`;
  }

  return `goal-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Converte `YYYY-MM-DD` para o formato brasileiro `DD/MM/YYYY`. */
export function formatGoalDate(date: string): string {
  if (!date) {
    return "—";
  }

  const [year, month, day] = date.split("-");

  if (!year || !month || !day) {
    return date;
  }

  return `${day}/${month}/${year}`;
}

/** Data de hoje no formato `YYYY-MM-DD`, sem deslocamento de fuso horário. */
export function getTodayGoalDate(): string {
  const now = new Date();
  const offsetInMilliseconds = now.getTimezoneOffset() * 60 * 1000;

  return new Date(now.getTime() - offsetInMilliseconds)
    .toISOString()
    .slice(0, 10);
}

/** Último dia do mês atual no formato `YYYY-MM-DD`. */
export function getCurrentMonthEndGoalDate(): string {
  const [year, month] = getTodayGoalDate().split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();

  return `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
}

/**
 * Indica se o valor já gasto ultrapassou o limite da meta.
 *
 * A comparação é feita em centavos para evitar falsos positivos causados por
 * arredondamento de ponto flutuante (ex.: 800.0000000001 > 800).
 */
export function isGoalOverLimit(
  goal: Pick<FinancialGoal, "maxAmount" | "spentAmount">,
): boolean {
  return (
    Math.round(goal.spentAmount * 100) > Math.round(goal.maxAmount * 100)
  );
}
