import { useEffect, useState } from "react";

import { API_URL } from '../services/api';

export type AuthenticatedUserState = {
  userName: string;
  isLoading: boolean;
};

/**
 * Carrega o nome do usuário autenticado para o cabeçalho das páginas internas.
 * A ausência de token (ou uma sessão inválida) redireciona para o login.
 *
 * `isLoading` começa como `true` e só é finalizado no `finally` da requisição,
 * permitindo que a Navbar e a saudação do Dashboard exibam skeletons em vez de
 * fallbacks como "Usuário" e "U".
 */
export function useAuthenticatedUser(): AuthenticatedUserState {
  const [userName, setUserName] = useState("Usuário");
  const [isLoading, setIsLoading] = useState(true);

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

        if (isMounted) {
          setUserName(user.name || user.nome || "Usuário");
        }
      } catch {
        if (isMounted) {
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
