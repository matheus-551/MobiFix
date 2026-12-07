import { api } from './api';
import type { Papel } from '../types';

export type NotificacaoApi = {
    id: string;
    usuarioId: string;
    destinatario: Papel;
    tipo: 'AGENDAMENTO_CRIADO' | 'AGENDAMENTO_ATUALIZADO' | 'AGENDAMENTO_REMARCADO' | 'AVALIACAO_RECEBIDA';
    referenciaId: string;
    titulo: string;
    mensagem: string;
    criadaEm: string;
    lidaEm: string | null;
};

export type PaginaNotificacoes = {
    content: NotificacaoApi[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    naoLidas: number;
};

export const minhasNotificacoes = (page = 0) =>
    api<PaginaNotificacoes>(`/notificacoes/me?page=${page}&size=20`);

export const consultarNotificacao = (id: string, uidEsperado?: string) =>
    api<NotificacaoApi>(`/notificacoes/me/${encodeURIComponent(id)}`, { uidEsperado });

export const marcarNotificacaoLida = (id: string, uidEsperado?: string) =>
    api<void>(`/notificacoes/me/${encodeURIComponent(id)}/lida`, { method: 'PUT', uidEsperado });
