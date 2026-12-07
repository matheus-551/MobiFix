package br.com.edu.ifpe.mobifix.api.notificacao.domain.port;

import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.Notificacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.PaginaNotificacoes;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface NotificacaoPort {

    UUID usuarioPrestador(UUID prestadorId);

    void registrar(Notificacao notificacao);

    PaginaNotificacoes listar(UUID usuarioId, int page, int size);

    Optional<Notificacao> consultar(UUID usuarioId, UUID notificacaoId);

    boolean marcarLida(UUID usuarioId, UUID notificacaoId, Instant agora);

    UUID registrarDispositivo(
            UUID usuarioId,
            UUID instalacaoId,
            String segredo,
            String token,
            Instant expiraEm,
            Instant agora);

    void revogarDispositivo(UUID instalacaoId, String segredo, UUID vinculo);

    void removerDispositivo(UUID usuarioId, UUID instalacaoId, String segredo);
}
