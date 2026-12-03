package br.com.edu.ifpe.mobifix.api.notificacao.application;

import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.Agendamento;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;

public interface NotificacoesEventos {

    void agendamentoCriado(Agendamento agendamento);

    void agendamentoAtualizado(Agendamento agendamento);

    void agendamentoRemarcado(Agendamento agendamento);

    void avaliacaoRecebida(Avaliacao avaliacao);
}
