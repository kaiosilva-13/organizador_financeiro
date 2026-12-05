import { useCallback, useEffect, useState } from "react";

import { AlertCircle, Plus, Target, Wallet } from "lucide-react";

import DashboardNavbar from "../components/dashboard/DashboardNavbar";
import CreateGoalModal from "../components/goals/CreateGoalModal";
import DeleteGoalModal from "../components/goals/DeleteGoalModal";
import EditGoalModal from "../components/goals/EditGoalModal";
import GoalsTable from "../components/goals/GoalsTable";
import AccountModal from "../components/modals/AccountModal";
import TransactionsEmptyState from "../components/transactions/TransactionsEmptyState";
import Skeleton from "../components/ui/Skeleton";
import TableSkeleton from "../components/ui/TableSkeleton";
import { useAuthenticatedUser } from "../hooks/useAuthenticatedUser";
import {
  cacheAccounts,
  getCachedAccounts,
  shouldWaitForAccounts,
} from "../lib/accountsCache";
import { createGoalId } from "../lib/goals";
import { fetchGoalSpentAmount } from "../lib/goalsApi";
import { DASHBOARD_NAV_ITEMS } from "../lib/navigation";
import { fetchAccounts, fetchCategories } from "../lib/transactionsApi";
import { API_URL } from "../services/api";
import type { Account, NewAccountInput } from "../types/account";
import type {
  FinancialGoal,
  GoalFormInput,
  GoalSpentPreviewInput,
} from "../types/goal";
import type { TransactionCategory } from "../types/transaction";

/**
 * Página de Metas Financeiras.
 *
 * O fluxo da tela é:
 * 1. valida se o usuário possui ao menos uma conta financeira ativa;
 * 2. exibe o estado vazio adequado (sem conta ou sem meta);
 * 3. permite cadastrar, editar e excluir metas mantidas no estado local;
 * 4. calcula o valor já gasto a partir das despesas da categoria no período.
 *
 * A persistência definitiva será feita pelos endpoints `/api/goals`, cujos
 * pontos de integração estão marcados com `TODO [BACKEND]` ao longo do arquivo.
 */
function FinancialGoals() {
  const { userName, isLoading: isLoadingProfile } = useAuthenticatedUser();

  const [accounts, setAccounts] = useState<Account[]>(
    () => getCachedAccounts() ?? [],
  );
  // Se a lista de contas já é conhecida, o skeleton não precisa esperar por
  // GET /accounts — especialmente quando ela está vazia.
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(() =>
    shouldWaitForAccounts(),
  );
  const [accountsError, setAccountsError] = useState("");
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [isLoadingGoals, setIsLoadingGoals] = useState(true);
  const [goalsError, setGoalsError] = useState("");
  const [categories, setCategories] = useState<TransactionCategory[]>([]);
  const [feedback, setFeedback] = useState("");

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinancialGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<FinancialGoal | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadAccounts() {
      try {
        // TODO [BACKEND]: Consultar GET /api/accounts para validar se o usuário possui ao menos uma conta financeira ativa antes de liberar o cadastro de metas.
        const data = await fetchAccounts();

        if (isMounted) {
          setAccounts(data);
          setAccountsError("");
        }
      } catch (error) {
        console.error("Erro ao carregar contas das metas financeiras:", error);

        if (isMounted) {
          setAccountsError(
            "Não foi possível carregar suas contas financeiras agora.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingAccounts(false);
        }
      }
    }

    loadAccounts();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadGoals() {
      try {
        // TODO [BACKEND]: Substituir estado local por chamada GET /api/goals para listar as metas financeiras do usuário, trazendo o campo 'valorJaGasto' calculado dinamicamente pelo back-end a partir da soma das despesas da respectiva categoria entre 'dataInicio' e 'dataFim'.
        //
        // Enquanto o endpoint não existe, as metas são mantidas apenas no
        // estado local e começam vazias a cada nova visita à página.
        await Promise.resolve();

        if (isMounted) {
          setGoalsError("");
        }
      } catch (error) {
        console.error("Erro ao carregar metas financeiras:", error);

        if (isMounted) {
          setGoalsError(
            "Não foi possível carregar suas metas financeiras agora.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingGoals(false);
        }
      }
    }

    loadGoals();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadCategories() {
      try {
        // As categorias são as mesmas usadas em Movimentações, incluindo as
        // padrões do sistema (Alimentação, Lazer, Transporte, Moradia etc.).
        const data = await fetchCategories();

        if (isMounted) {
          setCategories(data);
        }
      } catch (error) {
        console.error("Erro ao carregar categorias das metas:", error);
      }
    }

    loadCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!feedback) {
      return;
    }

    const timer = window.setTimeout(() => setFeedback(""), 4500);

    return () => window.clearTimeout(timer);
  }, [feedback]);

  const hasAccounts = accounts.length > 0;
  const isLoading =
    isLoadingAccounts || (hasAccounts && isLoadingGoals);
  const loadError = accountsError || (hasAccounts ? goalsError : "");

  /**
   * Recalcula o valor já gasto de uma meta.
   *
   * A chamada é feita em segundo plano para que a tabela apareça
   * imediatamente após o cadastro/edição. Quando o back-end passar a devolver
   * `valorJaGasto`, esta função e `fetchGoalSpentAmount` podem ser removidas.
   */
  const refreshGoalSpent = useCallback(
    async (goal: FinancialGoal) => {
      try {
        const spentAmount = await fetchGoalSpentAmount(goal, accounts);

        setGoals((currentGoals) =>
          currentGoals.map((currentGoal) => {
            const isSameGoal =
              currentGoal.id === goal.id &&
              currentGoal.category.id === goal.category.id &&
              currentGoal.startDate === goal.startDate &&
              currentGoal.endDate === goal.endDate;

            return isSameGoal
              ? { ...currentGoal, spentAmount }
              : currentGoal;
          }),
        );
      } catch (error) {
        console.error(
          "Erro ao calcular o valor já gasto da meta financeira:",
          error,
        );
      }
    },
    [accounts],
  );

  /**
   * Calcula a prévia exibida no formulário antes de salvar a meta.
   *
   * A leitura é feita sem alterar a lista de metas. Quando o backend passar a
   * expor `valorJaGasto`, a prévia pode consumir o mesmo agregado do servidor.
   */
  const getGoalSpentPreview = useCallback(
    async (input: GoalSpentPreviewInput) => {
      const category = categories.find(
        (currentCategory) => currentCategory.id === input.categoryId,
      );

      if (!category || !input.startDate || !input.endDate) {
        return 0;
      }

      return fetchGoalSpentAmount(
        {
          category,
          startDate: input.startDate,
          endDate: input.endDate,
        },
        accounts,
      );
    },
    [accounts, categories],
  );

  const handleOpenCreateModal = useCallback(() => {
    if (!hasAccounts) {
      return;
    }

    setIsCreateModalOpen(true);
  }, [hasAccounts]);

  const handleCloseCreateModal = useCallback(() => {
    setIsCreateModalOpen(false);
  }, []);

  const handleCloseEditModal = useCallback(() => {
    setEditingGoal(null);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setDeletingGoal(null);
  }, []);

  const handleCreateGoal = useCallback(
    (input: GoalFormInput) => {
      const category = categories.find(
        (currentCategory) => currentCategory.id === input.categoryId,
      );

      if (!category) {
        throw new Error("Selecione uma categoria válida para a meta.");
      }

      const newGoal: FinancialGoal = {
        id: createGoalId(),
        title: input.title,
        maxAmount: input.maxAmount,
        category,
        startDate: input.startDate,
        endDate: input.endDate,
        // TODO [BACKEND]: O valor já gasto deve ser calculado e devolvido pelo
        // servidor (soma das despesas da categoria entre `startDate` e
        // `endDate`). O valor zero é apenas o fallback local até a integração.
        spentAmount: 0,
      };

      setGoals((currentGoals) => [...currentGoals, newGoal]);
      setIsCreateModalOpen(false);
      setFeedback(`Meta "${newGoal.title}" cadastrada com sucesso.`);
      void refreshGoalSpent(newGoal);
    },
    [categories, refreshGoalSpent],
  );

  const handleUpdateGoal = useCallback(
    (input: GoalFormInput) => {
      if (!editingGoal) {
        throw new Error("Selecione uma meta financeira para editar.");
      }

      const category = categories.find(
        (currentCategory) => currentCategory.id === input.categoryId,
      );

      if (!category) {
        throw new Error("Selecione uma categoria válida para a meta.");
      }

      const updatedGoal: FinancialGoal = {
        ...editingGoal,
        title: input.title,
        maxAmount: input.maxAmount,
        category,
        startDate: input.startDate,
        endDate: input.endDate,
      };

      setGoals((currentGoals) =>
        currentGoals.map((goal) =>
          goal.id === updatedGoal.id ? updatedGoal : goal,
        ),
      );
      setEditingGoal(null);
      setFeedback(`Meta "${updatedGoal.title}" atualizada com sucesso.`);
      void refreshGoalSpent(updatedGoal);
    },
    [categories, editingGoal, refreshGoalSpent],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingGoal) {
      return;
    }

    const goalToDelete = deletingGoal;

    // TODO [BACKEND]: A exclusão definitiva será feita por DELETE /api/goals/:id.
    // Até lá, removemos a meta do estado local e atualizamos a tabela.
    setGoals((currentGoals) =>
      currentGoals.filter((goal) => goal.id !== goalToDelete.id),
    );
    setDeletingGoal(null);
    setFeedback(`Meta "${goalToDelete.title}" excluída.`);
  }, [deletingGoal]);

  const handleCloseAccountModal = useCallback(() => {
    setIsAccountModalOpen(false);
  }, []);

  const handleCreateAccount = useCallback(
    async (input: NewAccountInput) => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        window.location.replace("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/accounts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(input),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);

          throw new Error(
            errorData?.message || "Não foi possível cadastrar a conta.",
          );
        }

        const data = await response.json();
        const savedAccount: Account = {
          id: String(data.id),
          name: data.name ?? input.name,
          type: data.type ?? input.type,
          balance: Number(data.balance ?? input.balance),
        };

        const nextAccounts = [...accounts, savedAccount];
        setAccounts(nextAccounts);
        cacheAccounts(nextAccounts);
        setIsAccountModalOpen(false);
        setFeedback("Conta financeira cadastrada com sucesso.");
      } catch (error) {
        console.error("Erro ao cadastrar conta:", error);

        window.alert(
          error instanceof Error
            ? error.message
            : "Ocorreu um erro ao cadastrar a conta.",
        );
      }
    },
    [accounts],
  );

  return (
    <div className="min-h-svh bg-slate-50">
      <DashboardNavbar
        items={DASHBOARD_NAV_ITEMS}
        activeKey="goals"
        userName={userName}
        isLoadingUser={isLoadingProfile}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Metas financeiras
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Defina limites de gastos por categoria e acompanhe seu
              planejamento financeiro.
            </p>
          </div>

          {isLoading ? (
            <Skeleton className="h-10 w-48 rounded-lg" />
          ) : (
            !loadError &&
            hasAccounts && (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#4F26E9] px-4 text-sm font-semibold text-white transition hover:bg-[#411DCB] active:scale-[0.99]"
              >
                <Plus size={17} aria-hidden="true" />
                Cadastrar meta financeira
              </button>
            )
          )}
        </header>

        {feedback && (
          <p className="sr-only" role="status" aria-live="polite">
            {feedback}
          </p>
        )}

        <div className="mt-8">
          {isLoading ? (
            <TableSkeleton
              rows={5}
              columns={8}
              rounded="xl"
              showHeader={false}
              showFooter={false}
              breakpoint="lg"
            />
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={20}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-rose-600"
                />
                <div>
                  <p className="text-sm font-semibold text-rose-800">
                    {loadError}
                  </p>
                  <p className="mt-0.5 text-xs text-rose-600">
                    Verifique sua conexão e tente novamente.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-rose-300 bg-white px-4 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                Tentar novamente
              </button>
            </div>
          ) : !hasAccounts ? (
            <TransactionsEmptyState
              icon={Wallet}
              title="Nenhuma conta financeira cadastrada"
              description="Para cadastrar e acompanhar suas metas financeiras, você precisa primeiro ter uma conta financeira ativa no sistema."
              actionLabel="Cadastrar conta financeira"
              actionIcon={Plus}
              onAction={() => setIsAccountModalOpen(true)}
            />
          ) : goals.length === 0 ? (
            <TransactionsEmptyState
              icon={Target}
              title="Nenhuma meta financeira cadastrada"
              description="Você ainda não possui metas financeiras registradas. Cadastre sua primeira meta financeira para controlar seus limites de gastos."
              actionLabel="Cadastrar primeira meta financeira"
              actionIcon={Plus}
              onAction={handleOpenCreateModal}
            />
          ) : (
            <GoalsTable
              goals={goals}
              onEdit={setEditingGoal}
              onDelete={setDeletingGoal}
            />
          )}
        </div>
      </main>

      <AccountModal
        isOpen={isAccountModalOpen}
        account={null}
        onClose={handleCloseAccountModal}
        onSubmit={handleCreateAccount}
      />

      <CreateGoalModal
        isOpen={isCreateModalOpen && hasAccounts}
        categories={categories}
        onClose={handleCloseCreateModal}
        onSubmit={handleCreateGoal}
        getSpentPreview={getGoalSpentPreview}
      />

      <EditGoalModal
        isOpen={Boolean(editingGoal)}
        goal={editingGoal}
        categories={categories}
        onClose={handleCloseEditModal}
        onSubmit={handleUpdateGoal}
        getSpentPreview={getGoalSpentPreview}
      />

      <DeleteGoalModal
        isOpen={Boolean(deletingGoal)}
        goal={deletingGoal}
        onClose={handleCloseDeleteModal}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default FinancialGoals;
