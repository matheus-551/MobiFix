import { apiRequest } from "@/shared/lib/api/http";
import type { PublicProvider } from "../types";

export type TriageAction = "RECOMENDAR" | "CONFIRMAR" | "ESCOLHER";

export interface TriageCandidate {
  especialidadeId: number;
  nome: string;
  confianca: number;
  perguntas: string[];
}

/** Resposta de `POST /api/v1/assistente/triagem` (DTO `TriagemResponse`). */
export interface TriageResult {
  acao: TriageAction;
  /** Alerta de segurança por regra explícita (nunca pelo modelo); `null` quando não há risco. */
  alerta: string | null;
  candidatas: TriageCandidate[];
  /** Prestadores reais do cadastro; só vem preenchido em `RECOMENDAR`. */
  prestadores: PublicProvider[];
}

/**
 * `POST /api/v1/assistente/triagem` — exige token Firebase (o `apiRequest` já o envia, pois a rota não é pública).
 * A mensagem tem no máximo 500 caracteres; `uf` e `cidade` são opcionais e filtram os prestadores.
 */
export function triageProblem(message: string, uf?: string, city?: string): Promise<TriageResult> {
  return apiRequest<TriageResult>("/assistente/triagem", {
    method: "POST",
    body: {
      mensagem: message.trim(),
      uf: uf || undefined,
      cidade: city?.trim() || undefined,
    },
  });
}
