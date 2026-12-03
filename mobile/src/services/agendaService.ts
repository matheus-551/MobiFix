import { api } from './api';
import type { HorarioApi } from './contratos';
import { alterarDisponibilidade, type AcaoDisponibilidade } from '../utils/disponibilidadeAgenda';

export const minhaAgenda = (inicio: string, fim: string) =>
    api<HorarioApi[]>(`/prestadores/me/horarios?inicio=${inicio}&fim=${fim}`);

export const criarHorario = (body: { data: string; horaInicio: string; capacidadeTotal: number }) =>
    api<HorarioApi>('/prestadores/me/horarios', { method: 'POST', body });

export const editarHorario = (
    id: string,
    body: {
        data?: string;
        horaInicio?: string;
        capacidadeTotal: number;
        bloqueado: boolean;
    },
) =>
    api<HorarioApi>(`/prestadores/me/horarios/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body,
    });

export async function aplicarDisponibilidade(
    horarios: HorarioApi[],
    reservas: Map<string, number>,
    acao: AcaoDisponibilidade,
) {
    const falhas: { id: string; hora: string; erro: unknown }[] = [];

    for (const horario of horarios) {
        try {
            await editarHorario(
                horario.id,
                alterarDisponibilidade(horario, reservas.get(horario.id) ?? 0, acao),
            );
        } catch (erro) {
            falhas.push({ id: horario.id, hora: horario.horaInicio, erro });
        }
    }

    return { alterados: horarios.length - falhas.length, falhas };
}
