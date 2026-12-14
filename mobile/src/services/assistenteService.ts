import { api } from './api';
import { ItemCatalogo, PrestadorApi } from './contratos';

export type AcaoTriagem = 'RECOMENDAR' | 'SEM_PRESTADORES' | 'CONFIRMAR' | 'ESCOLHER' | 'INFORMAR_VEICULO';

export type CandidataTriagem = {
    especialidadeId: number;
    nome: string;
    confianca: number;
    perguntas: string[];
};

/** Comentário real de um cliente (avaliação verificada de um atendimento concluído). */
export type ComentarioTriagem = {
    texto: string;
    nota: number;
    data: string | null;
};

/** Prestador do cadastro com a reputação real; sem avaliações: média nula e quantidade 0. */
export type PrestadorRecomendado = PrestadorApi & {
    mediaGeral: number | null;
    quantidadeAvaliacoes: number;
    comentarios: ComentarioTriagem[];
};

export type ResultadoTriagem = {
    acao: AcaoTriagem;
    mensagem: string;
    alerta: string | null;
    veiculo: ItemCatalogo | null;
    candidatas: CandidataTriagem[];
    opcoesVeiculo: ItemCatalogo[];
    /** Já vêm ordenados do mais bem avaliado para o menos (compatíveis com o veículo e a especialidade). */
    prestadores: PrestadorRecomendado[];
};

export type ConsultaTriagem = {
    mensagem: string;
    cidade?: string;
    uf?: string;
    /** Escolha feita nos botões do chat (vale mais que a interpretação do texto). */
    especialidadeId?: number;
    tipoVeiculoId?: number;
};

/**
 * POST /api/v1/assistente/triagem. Exige token Firebase (rota não pública).
 * Mensagem de até 500 caracteres; os demais campos são opcionais.
 */
export const triarProblema = (consulta: ConsultaTriagem) =>
    api<ResultadoTriagem>('/assistente/triagem', {
        method: 'POST',
        body: {
            mensagem: consulta.mensagem.trim().slice(0, 500),
            cidade: consulta.cidade?.trim() || undefined,
            uf: consulta.uf || undefined,
            especialidadeId: consulta.especialidadeId,
            tipoVeiculoId: consulta.tipoVeiculoId,
        },
    });
