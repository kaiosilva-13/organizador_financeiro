const EMPTY_PURCHASES_STORAGE_KEY = "organizae:purchases-empty";

type StoredEmptyState = {
  /** Identifica a sessão que confirmou a ausência de compras. */
  token: string;
  empty: boolean;
};

/**
 * Cache do indicador "não há compras cadastradas".
 *
 * A tela de Controle de Compras só descobre que a lista está vazia depois de
 * `GET /purchases`. Guardar esse indicador — sem persistir os dados das
 * compras — permite mostrar o estado vazio imediatamente, sem skeleton, em
 * visitas seguintes e após recarregar a página.
 *
 * O token identifica a sessão atual: ao trocar de usuário, o indicador salvo
 * pela sessão anterior é ignorado.
 */
function readStoredEmptyState(): boolean {
  const token = localStorage.getItem("access_token");

  if (!token) {
    return false;
  }

  try {
    const raw = window.sessionStorage.getItem(EMPTY_PURCHASES_STORAGE_KEY);

    if (!raw) {
      return false;
    }

    const parsed = JSON.parse(raw) as Partial<StoredEmptyState>;

    return parsed.token === token && parsed.empty === true;
  } catch {
    return false;
  }
}

/** Confirma se a última consulta a `GET /purchases` retornou uma lista vazia. */
export function isPurchasesKnownEmpty(): boolean {
  return readStoredEmptyState();
}

/**
 * Indica se a tela ainda precisa aguardar `GET /purchases` para decidir entre
 * o skeleton e o estado vazio. Quando a lista já é conhecida como vazia, o
 * estado vazio pode aparecer imediatamente.
 */
export function shouldWaitForPurchases(): boolean {
  return !isPurchasesKnownEmpty();
}

/** Atualiza o indicador após carregar, criar ou excluir compras. */
export function setPurchasesEmptyState(isEmpty: boolean): void {
  const token = localStorage.getItem("access_token");

  try {
    if (token && isEmpty) {
      const state: StoredEmptyState = { token, empty: true };

      window.sessionStorage.setItem(
        EMPTY_PURCHASES_STORAGE_KEY,
        JSON.stringify(state),
      );
    } else {
      window.sessionStorage.removeItem(EMPTY_PURCHASES_STORAGE_KEY);
    }
  } catch {
    // sessionStorage indisponível: o skeleton volta a aparecer na próxima visita.
  }
}
