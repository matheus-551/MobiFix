"use client";

import { useEffect, useState } from "react";

export interface ResumeSignup {
  /** `true` quando o usuário chegou do login com senha correta, mas sem perfil no MobiFix. */
  resuming: boolean;
  email: string | null;
}

/**
 * Lê `?retomar=1&email=...` (definido pelo login e pelas rotas protegidas) para retomar um cadastro
 * interrompido: a conta do Firebase já existe e só falta criar o perfil na API.
 */
export function useResumeSignup(onEmail: (email: string) => void): ResumeSignup {
  const [state, setState] = useState<ResumeSignup>({ resuming: false, email: null });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("retomar") !== "1") return;
    const email = params.get("email");
    queueMicrotask(() => {
      setState({ resuming: true, email });
      if (email) onEmail(email);
    });
    // Executa só na montagem: o parâmetro vem da URL de chegada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return state;
}
