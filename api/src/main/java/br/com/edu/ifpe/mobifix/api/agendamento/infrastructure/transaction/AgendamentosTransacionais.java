package br.com.edu.ifpe.mobifix.api.agendamento.infrastructure.transaction;

import br.com.edu.ifpe.mobifix.api.agendamento.application.Agendamentos;
import br.com.edu.ifpe.mobifix.api.agendamento.application.CriarAgendamentoCommand;
import br.com.edu.ifpe.mobifix.api.agendamento.application.GerenciarAgendamentos;
import br.com.edu.ifpe.mobifix.api.agendamento.application.port.ContextoAgendamento;
import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.Agendamento;
import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.PaginaAgendamentos;
import br.com.edu.ifpe.mobifix.api.agendamento.domain.port.AgendamentoRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.application.NotificacoesEventos;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class AgendamentosTransacionais implements Agendamentos {

    private final GerenciarAgendamentos regras;

    private final NotificacoesEventos notificacoes;

    public AgendamentosTransacionais(
            ContextoAgendamento contexto,
            AgendamentoRepository repository,
            @Qualifier("agendaClock") Clock clock,
            NotificacoesEventos notificacoes) {
        this.notificacoes = notificacoes;
        regras = new GerenciarAgendamentos(contexto, repository, clock);
    }

    @Override
    @Transactional
    public Agendamento criar(String firebaseId, CriarAgendamentoCommand command) {
        Agendamento item = regras.criar(firebaseId, command);

        notificacoes.agendamentoCriado(item);

        return item;
    }

    @Override
    public Agendamento consultar(String firebaseId, UUID id) {
        return regras.consultar(firebaseId, id);
    }

    @Override
    public PaginaAgendamentos listarMeus(String firebaseId, int page, int size) {
        return regras.listarMeus(firebaseId, page, size);
    }

    @Override
    @Transactional
    public Agendamento confirmar(String firebaseId, UUID id) {
        Agendamento item = regras.confirmar(firebaseId, id);

        notificacoes.agendamentoAtualizado(item);

        return item;
    }

    @Override
    @Transactional
    public Agendamento cancelar(String firebaseId, UUID id) {
        Agendamento item = regras.cancelar(firebaseId, id);

        notificacoes.agendamentoAtualizado(item);

        return item;
    }

    @Override
    @Transactional
    public Agendamento concluir(String firebaseId, UUID id) {
        Agendamento item = regras.concluir(firebaseId, id);

        notificacoes.agendamentoAtualizado(item);

        return item;
    }

    @Override
    @Transactional
    public Agendamento remarcar(String firebaseId, UUID id, UUID horarioId) {
        Agendamento item = regras.remarcar(firebaseId, id, horarioId);

        notificacoes.agendamentoRemarcado(item);

        return item;
    }
}
