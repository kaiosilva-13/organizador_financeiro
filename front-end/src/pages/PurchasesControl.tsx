import { useCallback, useEffect, useMemo, useState } from "react";

import { AlertCircle, Plus, Wallet } from "lucide-react";

import DashboardNavbar from "../components/dashboard/DashboardNavbar";
import AccountModal from "../components/modals/AccountModal";
import DeletePurchaseModal from "../components/purchases/DeletePurchaseModal";
import PayInstallmentModal from "../components/purchases/PayInstallmentModal";
import PurchaseEmptyState from "../components/purchases/PurchaseEmptyState";
import PurchaseFormModal from "../components/purchases/PurchaseFormModal";
import PurchaseInstallmentsTable from "../components/purchases/PurchaseInstallmentsTable";
import PurchaseSummaryCard from "../components/purchases/PurchaseSummaryCard";
import TransactionsEmptyState from "../components/transactions/TransactionsEmptyState";
import { PurchaseSummarySkeleton } from "../components/ui/CardGridSkeleton";
import Skeleton from "../components/ui/Skeleton";
import TableSkeleton from "../components/ui/TableSkeleton";
import { useAuthenticatedUser } from "../hooks/useAuthenticatedUser";
import {
  cacheAccounts,
  getCachedAccounts,
  shouldWaitForAccounts,
} from "../lib/accountsCache";
import {
  INSUFFICIENT_BALANCE_MESSAGE,
  formatCurrency,
  wouldOverdraw,
} from "../lib/currency";
import { DASHBOARD_NAV_ITEMS } from "../lib/navigation";
import {
  createPurchase,
  deletePurchase,
  fetchPurchases,
  payPurchaseInstallment,
} from "../lib/purchasesApi";
import {
  setPurchasesEmptyState,
  shouldWaitForPurchases,
} from "../lib/purchasesCache";
import { fetchAccounts } from "../lib/transactionsApi";
import { API_URL } from "../services/api";
import type { Account, NewAccountInput } from "../types/account";
import type {
  InstallmentPaymentInput,
  Purchase,
  PurchaseFormInput,
  PurchaseInstallment,
} from "../types/purchase";

function PurchasesControl() {
  const { userName, isLoading: isLoadingProfile } = useAuthenticatedUser();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string | null>(
    null,
  );
  // Se a última consulta confirmou que não há compras, o estado vazio pode
  // aparecer imediatamente, sem skeleton.
  const [isLoadingPurchases, setIsLoadingPurchases] = useState(() =>
    shouldWaitForPurchases(),
  );
  const [purchasesError, setPurchasesError] = useState("");

  const [accounts, setAccounts] = useState<Account[]>(
    () => getCachedAccounts() ?? [],
  );
  // Se a lista de contas já é conhecida, não há motivo para exibir o skeleton
  // — especialmente quando ela está vazia.
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(() =>
    shouldWaitForAccounts(),
  );
  const [accountsError, setAccountsError] = useState("");
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [payingInstallment, setPayingInstallment] =
    useState<PurchaseInstallment | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const selectedPurchase = useMemo(
    () =>
      purchases.find((purchase) => purchase.id === selectedPurchaseId) ??
      purchases[0] ??
      null,
    [purchases, selectedPurchaseId],
  );

  const hasAccounts = accounts.length > 0;
  // Sem contas, não há compras a carregar: o estado vazio de conta aparece
  // imediatamente. Sem compras conhecidas, o estado vazio de compras também
  // dispensa o skeleton.
  const isLoading =
    isLoadingAccounts || (hasAccounts && isLoadingPurchases);
  const loadError = accountsError || (hasAccounts ? purchasesError : "");

  useEffect(() => {
    let isMounted = true;

    async function loadPurchases() {
      try {
        const data = await fetchPurchases();

        if (isMounted) {
          // Registra se a lista está vazia para dispensar o skeleton nas
          // próximas visitas, inclusive após recarregar a página.
          setPurchasesEmptyState(data.length === 0);
          setPurchases(data);
          setSelectedPurchaseId(data[0]?.id ?? null);
          setPurchasesError("");
        }
      } catch (error) {
        console.error("Erro ao carregar as compras:", error);

        if (isMounted) {
          setPurchasesError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar as compras.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingPurchases(false);
        }
      }
    }

    loadPurchases();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadAccounts() {
      try {
        const data = await fetchAccounts();

        if (isMounted) {
          setAccounts(data);
          setAccountsError("");
        }
      } catch (error) {
        console.error("Erro ao carregar contas do Controle de Compras:", error);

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
    if (!feedback) {
      return;
    }

    const timer = window.setTimeout(() => setFeedback(""), 4500);

    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleOpenCreateModal = useCallback(() => {
    if (!hasAccounts) {
      return;
    }

    setIsFormModalOpen(true);
  }, [hasAccounts]);

  const handleCloseCreateModal = useCallback(() => {
    setIsFormModalOpen(false);
  }, []);

  const handleCreatePurchase = useCallback(
    async (input: PurchaseFormInput) => {
      if (!hasAccounts) {
        throw new Error(
          "Cadastre uma conta financeira antes de registrar uma compra.",
        );
      }

      // Lança erro em caso de falha: o modal exibe a mensagem ao usuário.
      const purchase = await createPurchase(input);

      setPurchases((currentPurchases) => [purchase, ...currentPurchases]);
      setPurchasesEmptyState(false);
      setSelectedPurchaseId(purchase.id);
      setIsFormModalOpen(false);
      setFeedback(`Compra "${purchase.name}" cadastrada com sucesso.`);
    },
    [hasAccounts],
  );

  const handleSwitchPurchase = useCallback(() => {
    if (purchases.length < 2) {
      return;
    }

    const currentIndex = purchases.findIndex(
      (purchase) => purchase.id === selectedPurchase?.id,
    );
    const nextIndex = (currentIndex + 1) % purchases.length;

    setSelectedPurchaseId(purchases[nextIndex]?.id ?? null);
  }, [purchases, selectedPurchase]);

  const handleOpenPaymentModal = useCallback(
    (installment: PurchaseInstallment) => {
      setPayingInstallment(installment);
    },
    [],
  );

  const handleClosePaymentModal = useCallback(() => {
    setPayingInstallment(null);
  }, []);

  const handlePayInstallment = useCallback(
    async (input: InstallmentPaymentInput) => {
      const purchase = selectedPurchase;
      const installment = payingInstallment;

      if (!purchase || !installment) {
        throw new Error("Selecione uma prestação para registrar o pagamento.");
      }

      if (installment.status === "paid") {
        throw new Error("Esta parcela já foi paga.");
      }

      const account = accounts.find(
        (currentAccount) => currentAccount.id === input.accountId,
      );

      if (!account) {
        throw new Error("Selecione uma conta financeira válida.");
      }

      // O servidor valida de novo; aqui só evitamos a ida e volta à API.
      if (wouldOverdraw(account.balance, -installment.amount)) {
        throw new Error(INSUFFICIENT_BALANCE_MESSAGE);
      }

      const result = await payPurchaseInstallment(
        purchase.id,
        installment.id,
        input,
      );

      setPurchases((currentPurchases) =>
        currentPurchases.map((currentPurchase) =>
          currentPurchase.id === result.purchase.id
            ? result.purchase
            : currentPurchase,
        ),
      );

      const updatedAccounts = accounts.map((currentAccount) =>
        currentAccount.id === result.accountId
          ? { ...currentAccount, balance: result.accountBalance }
          : currentAccount,
      );

      setAccounts(updatedAccounts);
      cacheAccounts(updatedAccounts);

      setPayingInstallment(null);
      setFeedback(
        `Pagamento de ${formatCurrency(installment.amount)} registrado com sucesso.`,
      );
    },
    [accounts, payingInstallment, selectedPurchase],
  );

  const handleOpenDeleteModal = useCallback(() => {
    setIsDeleteModalOpen(true);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setIsDeleteModalOpen(false);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    const purchase = selectedPurchase;

    if (!purchase) {
      return;
    }

    // Lança erro em caso de falha: a modal exibe a mensagem ao usuário.
    await deletePurchase(purchase.id);

    const purchaseIndex = purchases.findIndex(
      (currentPurchase) => currentPurchase.id === purchase.id,
    );
    const remainingPurchases = purchases.filter(
      (currentPurchase) => currentPurchase.id !== purchase.id,
    );
    const nextIndex = Math.min(
      Math.max(purchaseIndex, 0),
      remainingPurchases.length - 1,
    );
    const nextPurchase =
      nextIndex >= 0 ? remainingPurchases[nextIndex] : null;

    setPurchases(remainingPurchases);
    setPurchasesEmptyState(remainingPurchases.length === 0);
    setSelectedPurchaseId(nextPurchase?.id ?? null);
    setIsDeleteModalOpen(false);
    setFeedback(`Compra "${purchase.name}" excluída.`);
  }, [purchases, selectedPurchase]);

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
        activeKey="purchases"
        userName={userName}
        isLoadingUser={isLoadingProfile}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Controle de compras
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Gerencie suas compras parceladas e acompanhe o progresso de cada
              prestação.
            </p>
          </div>

          {isLoadingAccounts ? (
            <Skeleton className="h-10 w-44 rounded-lg" />
          ) : (
            !loadError &&
            hasAccounts && (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#4F26E9] px-4 text-sm font-semibold text-white transition hover:bg-[#411DCB] active:scale-[0.99] sm:self-start"
              >
                <Plus size={17} aria-hidden="true" />
                Cadastrar compra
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
            <div className="flex flex-col gap-5">
              <PurchaseSummarySkeleton />
              <TableSkeleton
                rows={5}
                columns={5}
                rounded="xl"
                title="Prestações da compra"
                showFooter={false}
                breakpoint="lg"
              />
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            >
              <AlertCircle
                size={17}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              <span>{loadError}</span>
            </div>
          ) : !hasAccounts ? (
            <TransactionsEmptyState
              icon={Wallet}
              title="Você precisa criar uma conta financeira para poder cadastrar suas compras."
              description="Comece pela sua conta. Depois, registre suas compras parceladas e acompanhe os valores pagos, parcelas restantes e vencimentos."
              actionLabel="Cadastrar conta financeira"
              actionIcon={Plus}
              onAction={() => setIsAccountModalOpen(true)}
            />
          ) : selectedPurchase ? (
            <div className="flex flex-col gap-5">
              <PurchaseSummaryCard
                purchase={selectedPurchase}
                onDelete={handleOpenDeleteModal}
                onSwitch={handleSwitchPurchase}
              />

              <PurchaseInstallmentsTable
                purchase={selectedPurchase}
                onPay={handleOpenPaymentModal}
              />
            </div>
          ) : (
            <PurchaseEmptyState onCreate={handleOpenCreateModal} />
          )}
        </div>
      </main>

      <AccountModal
        isOpen={isAccountModalOpen}
        account={null}
        onClose={handleCloseAccountModal}
        onSubmit={handleCreateAccount}
      />

      <PurchaseFormModal
        isOpen={isFormModalOpen && hasAccounts}
        onClose={handleCloseCreateModal}
        onSubmit={handleCreatePurchase}
      />

      <PayInstallmentModal
        isOpen={Boolean(payingInstallment)}
        purchase={selectedPurchase}
        installment={payingInstallment}
        accounts={accounts}
        onClose={handleClosePaymentModal}
        onSubmit={handlePayInstallment}
      />

      <DeletePurchaseModal
        isOpen={isDeleteModalOpen}
        purchase={selectedPurchase}
        onClose={handleCloseDeleteModal}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default PurchasesControl;