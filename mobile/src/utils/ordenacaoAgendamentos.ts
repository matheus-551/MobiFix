import type { AgendamentoApi, StatusAgendamento } from '../services/contratos';
import { futuro } from './datas';

const ORDEM_STATUS: Record<StatusAgendamento, number> = {
    PENDENTE: 0,
    CONFIRMADO: 1,
    CONCLUIDO: 2,
    CANCELADO: 3,
};

export function compararAgendamentos(a: AgendamentoApi, b: AgendamentoApi) {
    const ordemStatus = ORDEM_STATUS[a.status] - ORDEM_STATUS[b.status];

    if (ordemStatus !== 0) {
        return ordemStatus;
    }

    const aFuturo = futuro(a.data, a.horaInicio);

    const bFuturo = futuro(b.data, b.horaInicio);

    if (aFuturo !== bFuturo) {
        return aFuturo ? -1 : 1;
    }

    const ordemData = `${a.data}${a.horaInicio}`.localeCompare(`${b.data}${b.horaInicio}`);

    return aFuturo ? ordemData : -ordemData;
}
