package br.com.edu.ifpe.mobifix.api.notificacao.infrastructure.transaction;

import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.Agendamento;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;
import br.com.edu.ifpe.mobifix.api.notificacao.application.GerenciarNotificacoes;
import br.com.edu.ifpe.mobifix.api.notificacao.application.NotificacoesEventos;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.Notificacao;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.model.PaginaNotificacoes;
import br.com.edu.ifpe.mobifix.api.notificacao.domain.port.NotificacaoPort;
import br.com.edu.ifpe.mobifix.api.usuario.domain.port.UsuarioRepository;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class NotificacoesTransacionais implements NotificacoesEventos {

    private final GerenciarNotificacoes regras;

    private final NotificacaoPort port;

    public NotificacoesTransacionais(
            NotificacaoPort port,
            UsuarioRepository usuarios,
            @Qualifier("agendaClock") Clock clock) {
        this.port = port;
        regras = new GerenciarNotificacoes(port, usuarios, clock);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void agendamentoCriado(Agendamento item) {
        regras.agendamentoCriado(item);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void agendamentoAtualizado(Agendamento item) {
        regras.agendamentoAtualizado(item);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void agendamentoRemarcado(Agendamento item) {
        regras.agendamentoRemarcado(item);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void avaliacaoRecebida(Avaliacao item) {
        regras.avaliacaoRecebida(item);
    }

    public PaginaNotificacoes listar(String firebaseId, int page, int size) {
        return regras.listar(firebaseId, page, size);
    }

    public Notificacao consultar(String firebaseId, UUID id) {
        return regras.consultar(firebaseId, id);
    }

    @Transactional
    public void marcarLida(String firebaseId, UUID id) {
        regras.marcarLida(firebaseId, id);
    }

    @Transactional
    public UUID registrarDispositivo(
            String firebaseId, UUID instalacaoId, String segredo, String token, Instant expiraEm) {
        return regras.registrarDispositivo(firebaseId, instalacaoId, segredo, token, expiraEm);
    }

    @Transactional
    public void revogarDispositivo(UUID instalacaoId, String segredo, UUID vinculo) {
        port.revogarDispositivo(instalacaoId, segredo, vinculo);
    }

    @Transactional
    public void removerDispositivo(String firebaseId, UUID instalacaoId, String segredo) {
        regras.removerDispositivo(firebaseId, instalacaoId, segredo);
    }
}
