import { api } from './api';
import { PrestadorApi } from './contratos';

export type AcaoTriagem = 'RECOMENDAR' | 'CONFIRMAR' | 'ESCOLHER';

export type CandidataTriagem = {
    especialidadeId: number;
    nome: string;
    confianca: number;
    perguntas: string[];
};

export type ResultadoTriagem = {
    acao: AcaoTriagem;
    alerta: string | null;
    candidatas: CandidataTriagem[];
    prestadores: PrestadorApi[];
};

/**
 * POST /api/v1/assistente/triagem. Exige token Firebase (rota não pública).
 * Mensagem de até 500 caracteres; cidade e UF são opcionais e filtram os prestadores reais do cadastro.
 */
export const triarProblema = (mensagem: string, cidade?: string, uf?: string) =>
    api<ResultadoTriagem>('/assistente/triagem', {
        method: 'POST',
        body: {
            mensagem: mensagem.trim(),
            cidade: cidade?.trim() || undefined,
            uf: uf || undefined,
        },
    });
