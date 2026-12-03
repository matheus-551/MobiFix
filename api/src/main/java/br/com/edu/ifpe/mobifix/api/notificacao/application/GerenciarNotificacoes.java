package br.com.edu.ifpe.mobifix.api.notificacao.application;

import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.Agendamento;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.Notificacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.PaginaNotificacoes;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.TipoNotificacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.port.NotificacaoPort;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.Usuario;
import br.com.edu.ifpe.mobifix.api.usuario.domain.port.UsuarioRepository;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

public class GerenciarNotificacoes implements NotificacoesEventos {

    private final NotificacaoPort port;

    private final UsuarioRepository usuarios;

    private final Clock clock;

    public GerenciarNotificacoes(NotificacaoPort port, UsuarioRepository usuarios, Clock clock) {
        this.port = port;
        this.usuarios = usuarios;
        this.clock = clock;
    }

    @Override
    public void agendamentoCriado(Agendamento item) {
        registrar(
                port.usuarioPrestador(item.prestadorId()),
                TipoUsuario.PRESTADOR,
                TipoNotificacao.AGENDAMENTO_CRIADO,
                item.id(),
                "Nova solicitação",
                "Você recebeu uma nova solicitação de agendamento.");
    }

    @Override
    public void agendamentoAtualizado(Agendamento item) {
        String situacao =
                switch (item.status()) {
                    case PENDENTE -> "pendente";
                    case CONFIRMADO -> "confirmado";
                    case CANCELADO -> "cancelado";
                    case CONCLUIDO -> "concluído";
                };

        registrarParaAmbos(
                item,
                TipoNotificacao.AGENDAMENTO_ATUALIZADO,
                "Agendamento atualizado",
                "O agendamento foi marcado como " + situacao + ".");
    }

    @Override
    public void agendamentoRemarcado(Agendamento item) {
        registrarParaAmbos(
                item,
                TipoNotificacao.AGENDAMENTO_REMARCADO,
                "Agendamento remarcado",
                "A data ou o horário do agendamento foi alterado.");
    }

    @Override
    public void avaliacaoRecebida(Avaliacao item) {
        registrar(
                port.usuarioPrestador(item.prestadorId()),
                TipoUsuario.PRESTADOR,
                TipoNotificacao.AVALIACAO_RECEBIDA,
                item.id(),
                "Nova avaliação",
                "Sua oficina recebeu uma nova avaliação de atendimento.");
    }

    public PaginaNotificacoes listar(String firebaseId, int page, int size) {
        if (page < 0 || size < 1 || size > 50) {
            throw new NotificacaoException(400, "Informe página válida e tamanho de 1 a 50.");
        }

        return port.listar(usuario(firebaseId).id(), page, size);
    }

    public Notificacao consultar(String firebaseId, UUID id) {
        return port.consultar(usuario(firebaseId).id(), id)
                .orElseThrow(() -> new NotificacaoException(404, "Notificação não encontrada."));
    }

    public void marcarLida(String firebaseId, UUID id) {
        if (!port.marcarLida(usuario(firebaseId).id(), id, clock.instant())) {
            throw new NotificacaoException(404, "Notificação não encontrada.");
        }
    }

    public UUID registrarDispositivo(
            String firebaseId, UUID instalacaoId, String segredo, String token, Instant expiraEm) {
        Instant agora = clock.instant();

        validarSegredo(segredo);

        if (token == null
                || !token.matches("(?:Expo|Exponent)PushToken\\[[A-Za-z0-9_-]{10,200}\\]")) {
            throw new NotificacaoException(400, "Informe um token Expo válido.");
        }

        if (instalacaoId == null
                || expiraEm == null
                || !expiraEm.isAfter(agora)
                || expiraEm.isAfter(agora.plus(Duration.ofHours(5)))) {
            throw new NotificacaoException(
                    400, "Informe uma instalação e um prazo de sessão válido.");
        }

        return port.registrarDispositivo(
                usuario(firebaseId).id(), instalacaoId, segredo, token, expiraEm, agora);
    }

    public void removerDispositivo(String firebaseId, UUID instalacaoId, String segredo) {
        validarSegredo(segredo);
        port.removerDispositivo(usuario(firebaseId).id(), instalacaoId, segredo);
    }

    private void registrarParaAmbos(
            Agendamento item, TipoNotificacao tipo, String titulo, String mensagem) {
        registrar(item.clienteId(), TipoUsuario.CLIENTE, tipo, item.id(), titulo, mensagem);
        registrar(
                port.usuarioPrestador(item.prestadorId()),
                TipoUsuario.PRESTADOR,
                tipo,
                item.id(),
                titulo,
                mensagem);
    }

    private void registrar(
            UUID usuarioId,
            TipoUsuario destinatario,
            TipoNotificacao tipo,
            UUID referenciaId,
            String titulo,
            String mensagem) {
        port.registrar(
                new Notificacao(
                        UUID.randomUUID(),
                        usuarioId,
                        destinatario,
                        tipo,
                        referenciaId,
                        titulo,
                        mensagem,
                        clock.instant(),
                        null));
    }

    private Usuario usuario(String firebaseId) {
        return usuarios.buscarPorFirebaseId(firebaseId)
                .filter(Usuario::ativo)
                .orElseThrow(() -> new NotificacaoException(403, "Conta indisponível."));
    }

    private void validarSegredo(String segredo) {
        if (segredo == null || !segredo.matches("[a-f0-9]{64}")) {
            throw new NotificacaoException(400, "Identificação da instalação inválida.");
        }
    }
}
