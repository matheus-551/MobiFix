import { apiRequest } from "@/shared/lib/api/http";
import type { CatalogItem, PublicProvider } from "../types";

export type TriageAction = "RECOMENDAR" | "SEM_PRESTADORES" | "CONFIRMAR" | "ESCOLHER" | "INFORMAR_VEICULO";

export interface TriageCandidate {
  especialidadeId: number;
  nome: string;
  confianca: number;
  perguntas: string[];
}

/** Comentário real de um cliente (avaliação verificada de um atendimento concluído). */
export interface TriageComment {
  texto: string;
  nota: number;
  data: string | null;
}

/** Prestador do cadastro com a reputação real; sem avaliações: `mediaGeral` nula e `quantidadeAvaliacoes` 0. */
export interface RecommendedProvider extends PublicProvider {
  mediaGeral: number | null;
  quantidadeAvaliacoes: number;
  comentarios: TriageComment[];
}

/** Resposta de `POST /api/v1/assistente/triagem` (DTO `TriagemResponse`). */
export interface TriageResult {
  acao: TriageAction;
  /** Texto pronto da resposta do assistente. */
  mensagem: string;
  /** Alerta de segurança por regra explícita (nunca pelo modelo); `null` quando não há risco. */
  alerta: string | null;
  /** Tipo de veículo entendido (texto ou botão); `null` se ainda não foi informado. */
  veiculo: CatalogItem | null;
  candidatas: TriageCandidate[];
  /** Tipos de veículo para escolher (só em `INFORMAR_VEICULO`). */
  opcoesVeiculo: CatalogItem[];
  /** Já vêm ordenados do mais bem avaliado para o menos (compatíveis com o veículo e a especialidade). */
  prestadores: RecommendedProvider[];
}

export interface TriageRequest {
  message: string;
  uf?: string;
  city?: string;
  /** Escolha feita nos botões do chat (vale mais que a interpretação do texto). */
  especialidadeId?: number;
  tipoVeiculoId?: number;
}

/**
 * `POST /api/v1/assistente/triagem` — exige token Firebase (o `apiRequest` já o envia).
 * A mensagem tem no máximo 500 caracteres; os demais campos são opcionais.
 */
export function triageProblem(request: TriageRequest): Promise<TriageResult> {
  return apiRequest<TriageResult>("/assistente/triagem", {
    method: "POST",
    body: {
      mensagem: request.message.trim().slice(0, 500),
      uf: request.uf || undefined,
      cidade: request.city?.trim() || undefined,
      especialidadeId: request.especialidadeId,
      tipoVeiculoId: request.tipoVeiculoId,
    },
  });
}
