import type { AgendamentoApi, HorarioApi } from '../services/contratos';
import { futuro } from './datas';

export type AcaoDisponibilidade = 'bloquear' | 'liberar' | 'remover';

export function contarReservas(agendamentos: AgendamentoApi[]): Map<string, number> {
    const reservas = new Map<string, number>();

    for (const item of agendamentos) {
        if (item.status !== 'PENDENTE' && item.status !== 'CONFIRMADO') {
            continue;
        }

        reservas.set(item.horarioId, (reservas.get(item.horarioId) ?? 0) + 1);
    }

    return reservas;
}

export function vagasLivres(horario: HorarioApi, reservas: Map<string, number>): number {
    if (horario.bloqueado || !futuro(horario.data, horario.horaInicio)) {
        return 0;
    }

    return Math.max(0, horario.capacidadeTotal - (reservas.get(horario.id) ?? 0));
}

export function alterarDisponibilidade(horario: HorarioApi, reservadas: number, acao: AcaoDisponibilidade) {
    return {
        capacidadeTotal: acao === 'remover' ? reservadas : horario.capacidadeTotal,
        bloqueado: acao !== 'liberar',
    };
}
