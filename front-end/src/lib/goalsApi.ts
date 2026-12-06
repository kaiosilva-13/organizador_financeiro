import type {
  FinancialGoal,
  GoalFormInput,
  GoalSpentPreviewInput,
} from "../types/goal";
import { API_URL } from "../services/api";

/**
 * Chamadas do módulo de Metas Financeiras ao back-end (todas autenticadas).
 *
 * - `GET    /goals`                       lista as metas já com `spentAmount`
 * - `GET    /goals/spent-preview`         prévia do valor gasto (formulário)
 * - `POST   /goals`
 * - `PUT    /goals/:id`
 * - `DELETE /goals/:id`
 *
 * O `spentAmount` (soma das despesas da categoria no período da meta) é
 * calculado e mantido pelo servidor: ele é refeito sempre que uma despesa é
 * cadastrada, editada ou excluída.
 */

async function request<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = localStorage.getItem("access_token");

  if (!token) {
    window.location.replace("/login");
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  const hasBody = init.body !== undefined;

  const response = await fetch(`${API_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
    },
    body: hasBody ? JSON.stringify(init.body) : undefined,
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

    throw new Error(message || "Não foi possível concluir a operação.");
  }

  return response.json() as Promise<T>;
}

/** Garante os tipos primitivos esperados pela interface. */
function normalizeGoal(goal: FinancialGoal): FinancialGoal {
  return {
    ...goal,
    id: String(goal.id),
    maxAmount: Number(goal.maxAmount),
    spentAmount: Number(goal.spentAmount),
    category: { ...goal.category, id: String(goal.category.id) },
  };
}

function toPayload(input: GoalFormInput) {
  return {
    title: input.title,
    maxAmount: input.maxAmount,
    categoryId: Number(input.categoryId),
    startDate: input.startDate,
    endDate: input.endDate,
  };
}

export async function fetchGoals(): Promise<FinancialGoal[]> {
  const goals = await request<FinancialGoal[]>("/goals");

  return goals.map(normalizeGoal);
}

export async function createGoal(
  input: GoalFormInput,
): Promise<FinancialGoal> {
  const goal = await request<FinancialGoal>("/goals", {
    method: "POST",
    body: toPayload(input),
  });

  return normalizeGoal(goal);
}

export async function updateGoal(
  goalId: string,
  input: GoalFormInput,
): Promise<FinancialGoal> {
  const goal = await request<FinancialGoal>(`/goals/${goalId}`, {
    method: "PUT",
    body: toPayload(input),
  });

  return normalizeGoal(goal);
}

export async function deleteGoal(goalId: string): Promise<void> {
  await request<{ message: string }>(`/goals/${goalId}`, {
    method: "DELETE",
  });
}

/**
 * Quanto já foi gasto na categoria dentro do período informado. Usado na
 * prévia do formulário, antes de a meta ser salva.
 */
export async function fetchGoalSpentPreview(
  input: GoalSpentPreviewInput,
): Promise<number> {
  const query = new URLSearchParams({
    categoryId: input.categoryId,
    startDate: input.startDate,
    endDate: input.endDate,
  });

  const result = await request<{ spentAmount: number }>(
    `/goals/spent-preview?${query.toString()}`,
  );

  return Number(result.spentAmount);
}
