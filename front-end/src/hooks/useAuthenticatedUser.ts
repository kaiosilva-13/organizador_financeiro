import { useEffect, useState } from "react";

import { API_URL } from '../services/api';

export type AuthenticatedUserState = {
  userName: string;
  isLoading: boolean;
};

/**
 * Último nome confirmado por GET /auth/me.
 *
 * As páginas são navegadas no cliente, então reaproveitar o nome evita exibir
 * o skeleton da saudação e do avatar a cada troca de rota. A sessão continua
 * sendo revalidada em segundo plano.
 */
let cachedUserName: string | null = null;

/** Limpa o nome em cache ao encerrar a sessão. */
export function clearCachedUserName(): void {
  cachedUserName = null;
}

/**
 * Carrega o nome do usuário autenticado para o cabeçalho das páginas internas.
 * A ausência de token (ou uma sessão inválida) redireciona para o login.
 *
 * `isLoading` só começa como `true` quando o nome ainda não é conhecido,
 * permitindo que a Navbar e a saudação do Dashboard exibam skeletons em vez de
 * fallbacks como "Usuário" e "U".
 */
export function useAuthenticatedUser(): AuthenticatedUserState {
  const [userName, setUserName] = useState(cachedUserName ?? "Usuário");
  const [isLoading, setIsLoading] = useState(cachedUserName === null);

  useEffect(() => {
    let isMounted = true;

    async function loadAuthenticatedUser() {
      const token = localStorage.getItem("access_token");

      if (!token) {
        window.location.replace("/login");

        if (isMounted) {
          setIsLoading(false);
        }

        return;
      }

      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          localStorage.removeItem("access_token");
          window.location.replace("/login");
          return;
        }

        const user = await response.json();
        const nextUserName = user.name || user.nome || "Usuário";

        cachedUserName = nextUserName;

        if (isMounted) {
          setUserName(nextUserName);
        }
      } catch {
        if (isMounted && cachedUserName === null) {
          setUserName("Usuário");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadAuthenticatedUser();

    return () => {
      isMounted = false;
    };
  }, []);

  return { userName, isLoading };
}
