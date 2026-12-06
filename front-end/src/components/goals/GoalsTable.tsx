import { Check, Info, Pencil, Trash2, X } from "lucide-react";

import { formatCurrency } from "../../lib/currency";
import { formatGoalDate, isGoalOverLimit } from "../../lib/goals";
import type { FinancialGoal } from "../../types/goal";
import type { TransactionCategory } from "../../types/transaction";

type GoalsTableProps = {
  goals: FinancialGoal[];
  onEdit: (goal: FinancialGoal) => void;
  onDelete: (goal: FinancialGoal) => void;
};

/**
 * Paleta suave dos badges de categoria.
 *
 * Os tons acompanham o protótipo da seção de metas. Categorias personalizadas
 * usam o tom lilás padrão da aplicação para manter a mesma linguagem visual.
 */
const categoryBadgeClasses: Record<string, string> = {
  alimentação: "border-indigo-100 bg-indigo-50 text-indigo-700",
  lazer: "border-purple-100 bg-purple-100 text-purple-700",
  transporte: "border-blue-100 bg-blue-50 text-blue-700",
  moradia: "border-sky-100 bg-sky-50 text-sky-700",
  saúde: "border-emerald-100 bg-emerald-50 text-emerald-700",
  educação: "border-amber-100 bg-amber-50 text-amber-700",
  outros: "border-slate-200 bg-slate-100 text-slate-600",
};

const defaultCategoryBadgeClasses =
  "border-indigo-100 bg-indigo-50 text-[#4F26E9]";

function CategoryBadge({ category }: { category: TransactionCategory }) {
  const badgeClasses =
    categoryBadgeClasses[category.name.toLocaleLowerCase("pt-BR")] ??
    defaultCategoryBadgeClasses;

  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClasses}`}
    >
      <span className="truncate">{category.name}</span>
    </span>
  );
}

function GoalStatusBadge({ isOverLimit }: { isOverLimit: boolean }) {
  const label = isOverLimit
    ? "Limite ultrapassado"
    : "Meta dentro do limite";

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
        isOverLimit
          ? "bg-red-100 text-red-600"
          : "bg-green-100 text-green-500"
      }`}
    >
      {isOverLimit ? (
        <X size={14} strokeWidth={3} aria-hidden="true" />
      ) : (
        <Check size={14} strokeWidth={3} aria-hidden="true" />
      )}
    </span>
  );
}

function RowActions({
  goal,
  onEdit,
  onDelete,
}: {
  goal: FinancialGoal;
  onEdit: (goal: FinancialGoal) => void;
  onDelete: (goal: FinancialGoal) => void;
}) {
  const actionButtonClasses =
    "flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none";

  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={() => onEdit(goal)}
        aria-label={`Editar meta ${goal.title}`}
        title="Editar meta"
        className={`${actionButtonClasses} hover:bg-indigo-50 hover:text-[#4F26E9] focus-visible:ring-[#4F26E9]`}
      >
        <Pencil size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => onDelete(goal)}
        aria-label={`Excluir meta ${goal.title}`}
        title="Excluir meta"
        className={`${actionButtonClasses} hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-rose-500`}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * Tabela de metas financeiras.
 *
 * O layout desktop replica as oito colunas do protótipo (título, categoria,
 * limite, valor gasto, início, fim, status e ações). Em telas menores os dados
 * são reorganizados em cartões para preservar a leitura sem rolagem horizontal.
 */
function GoalsTable({ goals, onEdit, onDelete }: GoalsTableProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[1000px] border-collapse text-left">
          <caption className="sr-only">
            Lista de metas financeiras cadastradas
          </caption>

          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70">
              <th
                scope="col"
                className="px-5 py-3 text-xs font-medium text-slate-500"
              >
                Título
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-slate-500"
              >
                Categoria
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-slate-500"
              >
                Valor máximo a ser gasto
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-slate-500"
              >
                <span className="inline-flex items-center gap-1.5">
                  Valor já gasto
                  <span
                    role="img"
                    aria-label="Soma das despesas da categoria no período da meta, incluindo lançamentos anteriores ao cadastro."
                    title="Soma das despesas da categoria no período da meta, incluindo lançamentos anteriores ao cadastro."
                    className="inline-flex cursor-help text-slate-400"
                  >
                    <Info size={13} aria-hidden="true" />
                  </span>
                </span>
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-slate-500"
              >
                Data de início
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-slate-500"
              >
                Data de fim
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-center text-xs font-medium text-slate-500"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-5 py-3 text-right text-xs font-medium text-slate-500"
              >
                Ações
              </th>
            </tr>
          </thead>

          <tbody>
            {goals.map((goal) => {
              const isOverLimit = isGoalOverLimit(goal);

              return (
                <tr
                  key={goal.id}
                  className="border-b border-slate-100 transition last:border-0 hover:bg-slate-50/60"
                >
                  <td className="px-5 py-4">
                    <p
                      className="max-w-[240px] truncate text-sm font-bold text-slate-900"
                      title={goal.title}
                    >
                      {goal.title}
                    </p>
                  </td>

                  <td className="px-4 py-4">
                    <CategoryBadge category={goal.category} />
                  </td>

                  <td className="px-4 py-4 text-sm font-bold whitespace-nowrap text-slate-900">
                    {formatCurrency(goal.maxAmount)}
                  </td>

                  <td
                    className={`px-4 py-4 text-sm font-bold whitespace-nowrap ${
                      isOverLimit ? "text-red-600" : "text-slate-900"
                    }`}
                  >
                    {formatCurrency(goal.spentAmount)}
                  </td>

                  <td className="px-4 py-4 text-xs whitespace-nowrap text-slate-500">
                    {formatGoalDate(goal.startDate)}
                  </td>

                  <td className="px-4 py-4 text-xs whitespace-nowrap text-slate-500">
                    {formatGoalDate(goal.endDate)}
                  </td>

                  <td className="px-4 py-4 text-center">
                    <GoalStatusBadge isOverLimit={isOverLimit} />
                  </td>

                  <td className="px-5 py-4">
                    <RowActions
                      goal={goal}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-100 lg:hidden">
        {goals.map((goal) => {
          const isOverLimit = isGoalOverLimit(goal);

          return (
            <li key={goal.id} className="px-4 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {goal.title}
                  </p>

                  <div className="mt-1.5">
                    <CategoryBadge category={goal.category} />
                  </div>
                </div>

                <GoalStatusBadge isOverLimit={isOverLimit} />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                <div>
                  <dt className="text-[11px] font-medium text-slate-400">
                    Valor máximo
                  </dt>
                  <dd className="text-sm font-bold text-slate-900">
                    {formatCurrency(goal.maxAmount)}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    Valor já gasto
                    <span
                      role="img"
                      aria-label="Soma das despesas da categoria no período da meta, incluindo lançamentos anteriores ao cadastro."
                      title="Soma das despesas da categoria no período da meta, incluindo lançamentos anteriores ao cadastro."
                      className="inline-flex cursor-help"
                    >
                      <Info size={11} aria-hidden="true" />
                    </span>
                  </dt>
                  <dd
                    className={`text-sm font-bold ${
                      isOverLimit ? "text-red-600" : "text-slate-900"
                    }`}
                  >
                    {formatCurrency(goal.spentAmount)}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] font-medium text-slate-400">
                    Data de início
                  </dt>
                  <dd className="text-xs text-slate-600">
                    {formatGoalDate(goal.startDate)}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] font-medium text-slate-400">
                    Data de fim
                  </dt>
                  <dd className="text-xs text-slate-600">
                    {formatGoalDate(goal.endDate)}
                  </dd>
                </div>
              </dl>

              <div className="mt-3">
                <RowActions goal={goal} onEdit={onEdit} onDelete={onDelete} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default GoalsTable;
