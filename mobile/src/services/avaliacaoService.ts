import { api, ErroApi } from './api';
import type { AvaliacaoApi, PaginaAvaliacoes, ResumoAvaliacoes } from './contratos';

export const avaliacoesPrestador = (id: string, page = 0) =>
    api<PaginaAvaliacoes>(`/prestadores/${encodeURIComponent(id)}/avaliacoes?page=${page}&size=20`, {
        publica: true,
    });

export const resumoPrestador = (id: string) =>
    api<ResumoAvaliacoes>(`/prestadores/${encodeURIComponent(id)}/avaliacoes/resumo`, { publica: true });

export const avaliacoesRecebidas = (page = 0) =>
    api<PaginaAvaliacoes>(`/prestadores/me/avaliacoes?page=${page}&size=20`);

export const meuResumo = () => api<ResumoAvaliacoes>('/prestadores/me/avaliacoes/resumo');

export async function minhaAvaliacao(id: string): Promise<AvaliacaoApi | null> {
    try {
        return await api<AvaliacaoApi>(`/avaliacoes/agendamento/${encodeURIComponent(id)}`);
    } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 404) return null;
        throw erro;
    }
}

async function listarAvaliacoes(caminho: string): Promise<AvaliacaoApi[]> {
    const itens: AvaliacaoApi[] = [];

    for (let page = 0; page < 250; page++) {
        const resposta = await api<PaginaAvaliacoes>(`${caminho}?page=${page}&size=20`);

        itens.push(...resposta.content);

        if (itens.length >= resposta.totalElements) return itens;
    }

    throw new ErroApi(0, 'Não foi possível carregar todas as avaliações.');
}

export const minhasAvaliacoes = () => listarAvaliacoes('/avaliacoes/me');

export const todasAvaliacoesRecebidas = () => listarAvaliacoes('/prestadores/me/avaliacoes');

export type DadosAvaliacao = {
    agendamentoId: string;
    notaGeral: number;
    comentario: string;
    servicos: { especialidadeId: number; nota: number }[];
};

export const salvarAvaliacao = (body: DadosAvaliacao, id?: string) =>
    api<AvaliacaoApi>(id ? `/avaliacoes/${encodeURIComponent(id)}` : '/avaliacoes', {
        method: id ? 'PUT' : 'POST',
        body,
    });

export const excluirAvaliacao = (id: string) =>
    api<void>(`/avaliacoes/${encodeURIComponent(id)}`, { method: 'DELETE' });

export function notasPrestadores(ids: string[]) {
    if (!ids.length)
        return Promise.resolve({} as Record<string, { mediaGeral: number | null; quantidade: number }>);

    return api<Record<string, { mediaGeral: number | null; quantidade: number }>>(
        `/avaliacoes/resumos?prestadorIds=${[...new Set(ids)].join(',')}`,
        { publica: true },
    );
}
