package br.com.edu.ifpe.mobifix.api.avaliacao.domain.port;

import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.StatusAgendamento;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.ResumoAvaliacoes;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public interface AvaliacaoRepository {

    Optional<Autor> buscarAutor(String firebaseId, boolean bloquear);

    Optional<Contexto> buscarContexto(UUID agendamentoId);

    Optional<Avaliacao> buscar(UUID id);

    Optional<Avaliacao> buscarPorAgendamento(UUID agendamentoId);

    Avaliacao salvar(Avaliacao avaliacao);

    void excluir(UUID id);

    boolean prestadorAtivo(UUID id);

    Pagina listar(UUID clienteId, UUID prestadorId, int page, int size);

    ResumoAvaliacoes resumir(UUID prestadorId, Long especialidadeId, Long tipoVeiculoId);

    Map<UUID, ResumoBasico> resumirPrestadores(List<UUID> ids);

    record Autor(UUID id, UUID prestadorId, TipoUsuario tipo, boolean ativo) {}

    record Contexto(
            UUID clienteId,
            UUID prestadorId,
            StatusAgendamento status,
            LocalDate data,
            Long tipoVeiculoId,
            Map<Long, String> servicos) {}

    record Pagina(List<Avaliacao> content, long totalElements, int number, int size) {}

    record ResumoBasico(BigDecimal mediaGeral, long quantidade) {}
}
