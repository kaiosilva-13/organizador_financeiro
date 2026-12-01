import type { Account } from "../types/account";

const EMPTY_ACCOUNTS_STORAGE_KEY = "organizae:accounts-empty";

/**
 * Cache em memória da última lista de contas carregada.
 *
 * As páginas internas são navegadas no cliente (React Router), então manter a
 * última resposta de `GET /accounts` permite saber imediatamente se o usuário
 * possui contas. Assim, telas que dependem de uma conta não exibem skeletons
 * de carregamento quando a lista já é conhecida e está vazia.
 *
 * A informação "não há contas" também é guardada na sessão do navegador para
 * sobreviver a um recarregamento. Nenhum dado da conta é persistido: apenas o
 * indicador de lista vazia, que é removido assim que uma conta é cadastrada ou
 * quando o usuário encerra a sessão.
 */
let cachedAccounts: Account[] | null = null;

function persistEmptyState(accounts: Account[]): void {
  try {
    if (accounts.length === 0) {
      window.sessionStorage.setItem(EMPTY_ACCOUNTS_STORAGE_KEY, "1");
    } else {
      window.sessionStorage.removeItem(EMPTY_ACCOUNTS_STORAGE_KEY);
    }
  } catch {
    // sessionStorage indisponível (ex.: modo privado): o cache em memória basta.
  }
}

function hasPersistedEmptyState(): boolean {
  try {
    return window.sessionStorage.getItem(EMPTY_ACCOUNTS_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function getCachedAccounts(): Account[] | null {
  return cachedAccounts;
}

export function cacheAccounts(accounts: Account[]): void {
  cachedAccounts = accounts;
  persistEmptyState(accounts);
}

/** Confirma se a última lista conhecida está vazia. */
export function isAccountsKnownEmpty(): boolean {
  if (cachedAccounts !== null) {
    return cachedAccounts.length === 0;
  }

  return hasPersistedEmptyState();
}

/**
 * Indica se a tela ainda precisa aguardar `GET /accounts`.
 *
 * Se a lista já está em memória ou a sessão confirmou que não há contas, não há
 * motivo para exibir o skeleton do carregamento de contas.
 */
export function shouldWaitForAccounts(): boolean {
  return cachedAccounts === null && !isAccountsKnownEmpty();
}

/** Limpa o cache ao encerrar a sessão. */
export function clearCachedAccounts(): void {
  cachedAccounts = null;

  try {
    window.sessionStorage.removeItem(EMPTY_ACCOUNTS_STORAGE_KEY);
  } catch {
    // Sem sessionStorage, o cache em memória já foi limpo.
  }
}
