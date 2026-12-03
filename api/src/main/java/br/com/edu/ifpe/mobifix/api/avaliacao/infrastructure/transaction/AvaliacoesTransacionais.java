package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.transaction;

import br.com.edu.ifpe.mobifix.api.avaliacao.application.AvaliarCommand;
import br.com.edu.ifpe.mobifix.api.avaliacao.application.GerenciarAvaliacoes;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.ResumoAvaliacoes;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.port.AvaliacaoRepository;
import br.com.edu.ifpe.mobifix.api.notificacao.application.NotificacoesEventos;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class AvaliacoesTransacionais {

    private final AvaliacaoRepository repository;

    private final GerenciarAvaliacoes gerenciar;

    private final NotificacoesEventos notificacoes;

    public AvaliacoesTransacionais(
            AvaliacaoRepository repository,
            @Qualifier("agendaClock") Clock clock,
            NotificacoesEventos notificacoes) {
        this.notificacoes = notificacoes;
        this.repository = repository;
        this.gerenciar = new GerenciarAvaliacoes(repository, clock);
    }

    @Transactional
    public Avaliacao criar(String firebaseId, UUID agendamentoId, AvaliarCommand command) {
        Avaliacao item = gerenciar.criar(firebaseId, agendamentoId, command);

        notificacoes.avaliacaoRecebida(item);

        return item;
    }

    @Transactional
    public Avaliacao editar(String firebaseId, UUID id, AvaliarCommand command) {
        return gerenciar.editar(firebaseId, id, command);
    }

    @Transactional
    public void excluir(String firebaseId, UUID id) {
        gerenciar.excluir(firebaseId, id);
    }

    public Avaliacao consultarAgendamento(String firebaseId, UUID agendamentoId) {
        return gerenciar.consultarAgendamento(firebaseId, agendamentoId);
    }

    public AvaliacaoRepository.Pagina listarCliente(String firebaseId, int page, int size) {
        validarPagina(page, size);
        var autor = gerenciar.autor(firebaseId, TipoUsuario.CLIENTE, false);
        return repository.listar(autor.id(), null, page, size);
    }

    public AvaliacaoRepository.Pagina listarPrestador(UUID id, int page, int size) {
        validarPagina(page, size);
        gerenciar.validarPrestador(id);
        return repository.listar(null, id, page, size);
    }

    public UUID prestadorAtual(String firebaseId) {
        var autor = gerenciar.autor(firebaseId, TipoUsuario.PRESTADOR, false);
        gerenciar.validarPrestador(autor.prestadorId());
        return autor.prestadorId();
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public ResumoAvaliacoes resumir(UUID id, Long especialidadeId, Long tipoVeiculoId) {
        gerenciar.validarPrestador(id);
        if ((especialidadeId != null && especialidadeId < 1)
                || (tipoVeiculoId != null && tipoVeiculoId < 1)) {
            throw new IllegalArgumentException(
                    "Os identificadores dos filtros devem ser positivos.");
        }
        return repository.resumir(id, especialidadeId, tipoVeiculoId);
    }

    public Map<UUID, AvaliacaoRepository.ResumoBasico> resumirPrestadores(List<UUID> ids) {
        if (ids.size() > 100) {
            throw new IllegalArgumentException("Consulte até 100 prestadores por vez.");
        }
        return repository.resumirPrestadores(ids.stream().distinct().toList());
    }

    private void validarPagina(int page, int size) {
        if (page < 0 || page > 1000000 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Informe page a partir de zero e size entre 1 e 100.");
        }
    }
}
