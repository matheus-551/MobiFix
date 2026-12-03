import { api, ErroApi } from './api';
import type { AgendamentoApi, HorarioDisponivel, Pagina } from './contratos';

export async function meusAgendamentos(): Promise<AgendamentoApi[]> {
    const itens: AgendamentoApi[] = [];

    for (let page = 0; page < 50; page++) {
        const resposta = await api<Pagina<AgendamentoApi>>(`/agendamentos/me?page=${page}&size=100`);

        itens.push(...resposta.content);

        if (page + 1 >= resposta.totalPages) return itens;
    }

    throw new ErroApi(0, 'Há agendamentos demais. Reduza a consulta ou contate o suporte.');
}

export const consultarAgendamento = (id: string) =>
    api<AgendamentoApi>(`/agendamentos/${encodeURIComponent(id)}`);

export const horariosDisponiveis = (prestadorId: string, inicio: string, fim = inicio) =>
    api<HorarioDisponivel[]>(
        `/prestadores/${encodeURIComponent(prestadorId)}/horarios?inicio=${inicio}&fim=${fim}`,
        { publica: true },
    );

export function criarAgendamento(body: {
    veiculoId: string;
    horarioId: string;
    especialidadeIds: number[];
    descricaoProblema: string;
}) {
    return api<AgendamentoApi>('/agendamentos', { method: 'POST', body });
}

export function alterarAgendamento(id: string, acao: 'confirmar' | 'cancelar' | 'concluir') {
    return api<AgendamentoApi>(`/agendamentos/${encodeURIComponent(id)}/${acao}`, { method: 'PATCH' });
}

export function remarcarAgendamento(id: string, horarioId: string) {
    return api<AgendamentoApi>(`/agendamentos/${encodeURIComponent(id)}/remarcar`, {
        method: 'PATCH',
        body: { horarioId },
    });
}
