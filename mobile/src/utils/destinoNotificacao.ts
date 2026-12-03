import type { NotificacaoApi } from '../services/notificacaoService';
import type { Perfil } from '../types';

export function destinoNotificacao(item: NotificacaoApi, perfil: Perfil) {
    if (item.usuarioId !== perfil.id || item.destinatario !== perfil.papel) return null;

    if (item.tipo === 'AVALIACAO_RECEBIDA') {
        return perfil.papel === 'PRESTADOR' ? { pathname: '/prestador/avaliacoes' as const } : null;
    }

    return {
        pathname:
            perfil.papel === 'CLIENTE'
                ? ('/cliente/agendamento' as const)
                : ('/prestador/solicitacao' as const),
        params: { id: item.referenciaId },
    };
}

export function identificarPush(data: unknown): { notificacaoId: string; usuarioId: string } | null {
    if (!data || typeof data !== 'object') return null;

    const item = data as Record<string, unknown>;

    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    return typeof item.notificacaoId === 'string' &&
        typeof item.usuarioId === 'string' &&
        uuid.test(item.notificacaoId) &&
        uuid.test(item.usuarioId)
        ? { notificacaoId: item.notificacaoId, usuarioId: item.usuarioId }
        : null;
}
