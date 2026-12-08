import { useCallback, useEffect, useMemo, useState } from "react";

import {
  CalendarDays,
  FileText,
  Plus,
  Scale,
  Tag,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import DashboardNavbar from "../components/dashboard/DashboardNavbar";
import AccountCard from "../components/dashboard/AccountCard";
import DashboardCard from "../components/dashboard/DashboardCard";
import EmptyStateCard from "../components/dashboard/EmptyStateCard";
import SummaryCard from "../components/dashboard/SummaryCard";
import AccountModal from "../components/modals/AccountModal";
import DashboardSkeleton, {
  DashboardGreetingSkeleton,
} from "../components/ui/DashboardSkeleton";
import { useAuthenticatedUser } from "../hooks/useAuthenticatedUser";
import { API_URL } from '../services/api';
import {
  cacheAccounts,
  getCachedAccounts,
  shouldWaitForAccounts,
} from "../lib/accountsCache";
import { fetchDashboardSummary } from "../lib/dashboardApi";
import { DASHBOARD_NAV_ITEMS } from "../lib/navigation";
import type { Account, NewAccountInput } from "../types/account";
import type { DashboardSummary } from "../types/dashboard";

export type TransactionType = "income" | "expense";

export type Transaction = {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
};

export type CategorySummary = {
  name: string;
  amount: number;
};

export type Purchase = {
  id: string;
  name: string;
  total: number;
  installments: number;
  paidInstallments: number;
};

export type Goal = {
  id: string;
  title: string;
  target: number;
  saved: number;
};

function Dashboard() {
  const { userName, isLoading: isLoadingProfile } = useAuthenticatedUser();
  const [activeNav, setActiveNav] = useState("overview");
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(() =>
    shouldWaitForAccounts(),
  );

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories] = useState<CategorySummary[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  /**
   * Resumo dos indicadores de receitas, despesas e resultado do mês.
   *
   * Guarda também o `accountId` consultado para que o painel nunca exiba, nem
   * por um instante, o resumo da conta anterior ao trocar de conta.
   *
   * O saldo disponível não usa este estado: ele continua vindo de
   * `GET /accounts` e o card permanece com a lógica atual.
   */
  const [summaryState, setSummaryState] = useState<{
    accountId: string;
    data: DashboardSummary;
  } | null>(null);

  /**
   * Estado local de contas.
   *
   * Inicia vazio: cada usuário deve cadastrar a própria conta. Ao integrar com
   * o back-end, carregue `accounts` via `GET /accounts` e mantenha
   * `activeAccountIndex` apontando para a conta exibida. `editingAccount`
   * guarda a conta aberta na modal de edição.
   */
  const [accounts, setAccounts] = useState<Account[]>(
    () => getCachedAccounts() ?? [],
  );
  const [activeAccountIndex, setActiveAccountIndex] = useState(0);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadAccounts() {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          window.location.replace("/login");
          return;
        }

        const response = await fetch(`${API_URL}/accounts`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Não foi possível carregar as contas.");
        }

        const data: Account[] = await response.json();
        const normalizedAccounts = data.map((account) => ({
          ...account,
          id: String(account.id),
          balance: Number(account.balance),
        }));

        cacheAccounts(normalizedAccounts);

        if (isMounted) {
          setAccounts(normalizedAccounts);
          setActiveAccountIndex(0);
        }
      } catch (error) {
        console.error("Erro ao carregar contas:", error);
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

    async function loadDashboard() {
      setIsLoadingDashboard(true);

      try {
        const token = localStorage.getItem("access_token");

        // Este endpoint alimenta as listas da Visão Geral (movimentações
        // recentes, compras e metas). O resumo dos cards usa
        // GET /dashboard/summary (ver efeito abaixo).
        const response = await fetch(`${API_URL}/dashboard/overview`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        if (!isMounted) {
          return;
        }

        setTransactions(data.transactions ?? []);
        setPurchases(data.purchases ?? []);
        setGoals(data.goals ?? []);
      } catch {
        setTransactions([]);
      } finally {
        if (isMounted) {
          setIsLoadingDashboard(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const activeAccount = accounts[activeAccountIndex] ?? accounts[0] ?? null;
  const activeAccountId = activeAccount?.id;

  /**
   * Busca o resumo da conta selecionada no painel.
   *
   * TODO [BACKEND]: implementar `GET /dashboard/summary?accountId=:id`.
   * O contrato completo (campos, regras de soma, período e autorização) está
   * documentado em `front-end/src/lib/dashboardApi.ts`.
   *
   * O card de saldo disponível não é alterado por este efeito: ele continua
   * usando `GET /accounts` (ver `availableBalance` abaixo).
   */
  useEffect(() => {
    if (!activeAccountId) {
      return;
    }

    const accountId = activeAccountId;
    let isCurrent = true;

    async function loadSummary() {
      try {
        const data = await fetchDashboardSummary(accountId);

        if (isCurrent) {
          setSummaryState({ accountId, data });
        }
      } catch (error) {
        if (isCurrent) {
          setSummaryState(null);
          console.error(
            "Não foi possível carregar o resumo da Visão Geral. " +
              "Verifique se o endpoint GET /dashboard/summary está implementado. " +
              "Contrato esperado em front-end/src/lib/dashboardApi.ts.",
            error,
          );
        }
      }
    }

    loadSummary();

    return () => {
      isCurrent = false;
    };
  }, [activeAccountId]);

  // Só usa o resumo se ele pertence à conta atualmente selecionada.
  // A checagem de `summaryState` e `activeAccountId` evita comparar dois
  // `undefined` (sem conta ativa e sem resumo) e tentar ler `null.data`.
  const summary =
    summaryState && activeAccountId && summaryState.accountId === activeAccountId
      ? summaryState.data
      : null;

  /**
   * O card de saldo disponível continua usando a mesma regra já existente.
   * Os demais indicadores vêm do resumo carregado via back-end.
   */
  const { balance } = useMemo(() => {
    const totalIncome = transactions
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + item.amount, 0);

    const totalExpenses = transactions
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + item.amount, 0);

    return {
      balance: transactions.length > 0 ? totalIncome - totalExpenses : null,
    };
  }, [transactions]);

  // Receitas, despesas e resultado do mês vêm do back-end. Enquanto o
  // endpoint não estiver disponível, os cards permanecem sem valor.
  const income = summary?.income ?? null;
  const expenses = summary?.expenses ?? null;
  const monthResult = summary?.monthResult ?? null;

  const hasAccounts = accounts.length > 0;

  // Sem contas, não há dados financeiros para carregar na visão geral. Nesse
  // caso, o layout real (com estados vazios) aparece imediatamente, sem
  // esperar pela resposta de GET /dashboard/overview.
  const isContentLoading =
    isLoadingAccounts || (hasAccounts && isLoadingDashboard);

  const hasPurchases = purchases.length > 0;
  const hasCategories = categories.length > 0;
  const hasTransactions = transactions.length > 0;
  const hasGoals = goals.length > 0;

  // O saldo já vem calculado do servidor (GET /accounts).
  const availableBalance =
    transactions.length > 0 ? balance : (activeAccount?.balance ?? null);

  const handleOpenCreateAccountModal = useCallback(() => {
    setEditingAccount(null);
    setIsAccountModalOpen(true);
  }, []);

  const handleOpenEditAccountModal = useCallback(() => {
    if (!activeAccount) {
      return;
    }

    setEditingAccount(activeAccount);
    setIsAccountModalOpen(true);
  }, [activeAccount]);

  const handleCloseAccountModal = useCallback(() => {
    setIsAccountModalOpen(false);
    setEditingAccount(null);
  }, []);


  const handleSubmitAccount = useCallback(
    async (input: NewAccountInput) => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        window.location.replace("/login");
        return;
      }

      const isEditing = editingAccount !== null;

      const url = isEditing
        ? `${API_URL}/accounts/${editingAccount.id}`
        : `${API_URL}/accounts`;

      try {
        const response = await fetch(url, {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(input),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);

          throw new Error(
            errorData?.message || "Não foi possível salvar a conta."
          );
        }


        const data = await response.json();
        const savedId = String(data.id ?? editingAccount?.id ?? "");

        const accountsResponse = await fetch(`${API_URL}/accounts`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!accountsResponse.ok) {
          throw new Error("Conta salva, mas não foi possível atualizar a lista.");
        }

        const accountsData: Account[] = await accountsResponse.json();

        const refreshedAccounts = accountsData.map((account) => ({
          ...account,
          id: String(account.id),
          balance: Number(account.balance),
        }));

        setAccounts(refreshedAccounts);
        cacheAccounts(refreshedAccounts);

        const updatedIndex = refreshedAccounts.findIndex(
          (account) => account.id === savedId
        );

        if (updatedIndex >= 0) {
          setActiveAccountIndex(updatedIndex);
        } else if (refreshedAccounts.length > 0) {
          setActiveAccountIndex(0);
        }

        handleCloseAccountModal();
      } catch (error) {
        console.error("Erro ao salvar conta:", error);

        window.alert(
          error instanceof Error
            ? error.message
            : "Ocorreu um erro ao salvar a conta."
        );
      }
    },
    [editingAccount, handleCloseAccountModal],
  );



  const handleDeleteAccount = useCallback(async () => {
    if (!activeAccount) return;

    const confirmed = window.confirm(
      `Tem certeza que deseja excluir a conta "${activeAccount.name}"? Essa ação não pode ser desfeita.`
    );

    if (!confirmed) return;

    const token = localStorage.getItem("access_token");

    if (!token) {
      window.location.replace("/login");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/accounts/${activeAccount.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.message || "Não foi possível excluir a conta."
        );
      }

      const remainingAccounts = accounts.filter(
        (account) => account.id !== activeAccount.id
      );

      setAccounts(remainingAccounts);
      cacheAccounts(remainingAccounts);

      // O servidor remove as movimentações (e seus comprovantes) da conta
      // excluída.
      setActiveAccountIndex((currentIndex) =>
        remainingAccounts.length === 0
          ? 0
          : Math.min(currentIndex, remainingAccounts.length - 1)
      );
    } catch (error) {
      console.error("Erro ao excluir conta:", error);

      window.alert(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro ao excluir a conta."
      );
    }
  }, [accounts, activeAccount]);

  const handleSwitchAccount = useCallback(() => {
    if (accounts.length < 2) {
      return;
    }

    setActiveAccountIndex(
      (currentIndex) => (currentIndex + 1) % accounts.length,
    );
  }, [accounts.length]);

  return (
    <div className="min-h-svh bg-slate-50">
      <DashboardNavbar
        items={DASHBOARD_NAV_ITEMS}
        activeKey={activeNav}
        userName={userName}
        isLoadingUser={isLoadingProfile}
        onNavigate={setActiveNav}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {isLoadingProfile ? (
            <DashboardGreetingSkeleton />
          ) : (
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                Olá, {userName}
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Acompanhe suas finanças e planeje seus próximos passos.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleOpenCreateAccountModal}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#4F26E9] px-5 text-sm font-semibold text-white transition hover:bg-[#411DCB] active:scale-[0.99] sm:w-auto"
          >
            <Plus size={18} />
            Cadastrar nova conta financeira
          </button>
        </header>

        {isContentLoading ? (
          <DashboardSkeleton />
        ) : (
          <>
            <section className="mt-8">
              <AccountCard
                account={activeAccount}
                position={accounts.length > 0 ? activeAccountIndex + 1 : 0}
                totalAccounts={accounts.length}
                onSwitch={handleSwitchAccount}
                onCreate={handleOpenCreateAccountModal}
                onEdit={handleOpenEditAccountModal}
                onDelete={handleDeleteAccount}
              />
            </section>

            <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* Card de saldo disponível: mantido como está, com dados de
                  GET /accounts. */}
              <SummaryCard
                label="Saldo disponível"
                icon={Wallet}
                tone="brand"
                value={availableBalance}
                hint="Suas informações aparecerão aqui após o primeiro lançamento."
              />

              {/* Receitas, despesas e resultado do mês: valores de
                  GET /dashboard/summary?accountId=... (contrato em
                  lib/dashboardApi.ts). */}
              <SummaryCard
                label="Receitas"
                icon={TrendingDown}
                tone="positive"
                value={income}
                hint="Total recebido na conta selecionada no mês."
              />

              <SummaryCard
                label="Despesas"
                icon={TrendingUp}
                tone="negative"
                value={expenses}
                hint="Total gasto na conta selecionada no mês."
              />

              <SummaryCard
                label="Resultado do mês"
                icon={Scale}
                tone="neutral"
                value={monthResult}
                hint="Diferença entre receitas e despesas do mês na conta selecionada."
              />
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <DashboardCard title="Controle de compras">
                {hasPurchases ? (
                  <ul className="mt-4 flex flex-col gap-3">
                    {purchases.map((purchase) => (
                      <li
                        key={purchase.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="font-medium text-slate-700">
                          {purchase.name}
                        </span>

                        <span className="text-slate-500">
                          {purchase.paidInstallments}/{purchase.installments} parcelas
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyStateCard
                    icon={CalendarDays}
                    title="Cadastre e acompanhe suas compras"
                    description="Registre compras parceladas e bens como carro ou casa para ver quanto já foi pago e quanto ainda falta."
                  />
                )}
              </DashboardCard>

              <DashboardCard title="Gastos por categoria">
                {hasCategories ? (
                  <ul className="mt-4 flex flex-col gap-3">
                    {categories.map((category) => (
                      <li
                        key={category.name}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="font-medium text-slate-700">
                          {category.name}
                        </span>

                        <span className="text-slate-500">
                          {new Intl.NumberFormat("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          }).format(category.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyStateCard
                    icon={Tag}
                    title="Nenhuma despesa registrada"
                    description="Quando você cadastrar despesas, verá aqui como seus gastos se distribuem por categoria."
                  />
                )}
              </DashboardCard>
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <DashboardCard title="Movimentações recentes">
                {hasTransactions ? (
                  <ul className="mt-4 flex flex-col gap-3">
                    {transactions.map((transaction) => (
                      <li
                        key={transaction.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="font-medium text-slate-700">
                          {transaction.description}
                        </span>

                        <span
                          className={
                            transaction.type === "income"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }
                        >
                          {new Intl.NumberFormat("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          }).format(transaction.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyStateCard
                    icon={FileText}
                    title="Tudo pronto para o seu primeiro lançamento"
                    description="Adicione suas receitas e despesas para começar a acompanhar sua vida financeira em tempo real."
                    actionLabel="Adicionar lançamento"
                    actionVariant="primary"
                  />
                )}
              </DashboardCard>

              <DashboardCard title="Metas financeiras">
                {hasGoals ? (
                  <ul className="mt-4 flex flex-col gap-3">
                    {goals.map((goal) => (
                      <li key={goal.id} className="flex flex-col gap-1.5 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium text-slate-700">
                            {goal.title}
                          </span>

                          <span className="text-slate-500">
                            {Math.round((goal.saved / goal.target) * 100)}%
                          </span>
                        </div>

                        <span className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <span
                            className="block h-full rounded-full bg-[#4F26E9]"
                            style={{
                              width: `${Math.min(
                                (goal.saved / goal.target) * 100,
                                100,
                              )}%`,
                            }}
                          />
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyStateCard
                    icon={Target}
                    title="Dê um destino aos seus planos"
                    description="Crie metas financeiras e acompanhe o quanto falta para conquistar cada objetivo."
                    actionLabel="Criar primeira meta"
                    actionVariant="outline"
                  />
                )}
              </DashboardCard>
            </section>
          </>
        )}
      </main>

      <AccountModal
        isOpen={isAccountModalOpen}
        account={editingAccount}
        onClose={handleCloseAccountModal}
        onSubmit={handleSubmitAccount}
      />
    </div>
  );
}

export default Dashboard;