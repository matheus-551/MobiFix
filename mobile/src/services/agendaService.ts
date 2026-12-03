import { api } from './api';
import type { HorarioApi } from './contratos';

export const minhaAgenda = (inicio: string, fim: string) =>
  api<HorarioApi[]>(`/prestadores/me/horarios?inicio=${inicio}&fim=${fim}`);
export const criarHorario = (body: {
  data: string;
  horaInicio: string;
  capacidadeTotal: number;
}) => api<HorarioApi>('/prestadores/me/horarios', { method: 'POST', body });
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
