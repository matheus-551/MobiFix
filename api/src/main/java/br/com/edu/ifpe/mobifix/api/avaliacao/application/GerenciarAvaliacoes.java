package br.com.edu.ifpe.mobifix.api.avaliacao.application;

import br.com.edu.ifpe.mobifix.api.agendamento.domain.model.StatusAgendamento;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.port.AvaliacaoRepository;
import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;

import java.text.Normalizer;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

public class GerenciarAvaliacoes {

    private final AvaliacaoRepository repository;

    private final Clock clock;

    public GerenciarAvaliacoes(AvaliacaoRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    public Avaliacao criar(String firebaseId, UUID agendamentoId, AvaliarCommand command) {
        var autor = autor(firebaseId, TipoUsuario.CLIENTE, true);
        var contexto =
                repository
                        .buscarContexto(agendamentoId)
                        .filter(item -> item.clienteId().equals(autor.id()))
                        .orElseThrow(GerenciarAvaliacoes::naoEncontrado);

        if (contexto.status() != StatusAgendamento.CONCLUIDO) {
            throw new AvaliacaoException(
                    AvaliacaoException.Motivo.REGRA,
                    "Somente atendimentos concluídos podem ser avaliados.");
        }

        if (repository.buscarPorAgendamento(agendamentoId).isPresent()) {
            throw new AvaliacaoException(
                    AvaliacaoException.Motivo.CONFLITO,
                    "Este atendimento já possui uma avaliação.");
        }

        validar(command, contexto.servicos().keySet());
        var notas =
                command.servicos().stream()
                        .map(nota ->
                                new Avaliacao.NotaServico(
                                        nota.especialidadeId(),
                                        contexto.servicos().get(nota.especialidadeId()),
                                        nota.nota()))
                        .sorted(Comparator.comparing(Avaliacao.NotaServico::especialidadeId))
                        .toList();
        var agora = clock.instant().truncatedTo(ChronoUnit.MICROS);

        return repository.salvar(
                new Avaliacao(
                        UUID.randomUUID(),
                        agendamentoId,
                        contexto.prestadorId(),
                        autor.id(),
                        command.notaGeral(),
                        normalizar(command.comentario()),
                        contexto.data(),
                        contexto.tipoVeiculoId(),
                        notas,
                        agora,
                        agora));
    }

    public Avaliacao editar(String firebaseId, UUID id, AvaliarCommand command) {
        var autor = autor(firebaseId, TipoUsuario.CLIENTE, true);
        var atual = propria(id, autor.id());
        validar(
                command,
                atual.servicos().stream()
                        .map(Avaliacao.NotaServico::especialidadeId)
                        .collect(Collectors.toSet()));
        var novasNotas =
                command.servicos().stream()
                        .collect(
                                Collectors.toMap(
                                        AvaliarCommand.NotaServico::especialidadeId,
                                        AvaliarCommand.NotaServico::nota));
        var notas =
                atual.servicos().stream()
                        .map(servico ->
                                new Avaliacao.NotaServico(
                                        servico.especialidadeId(),
                                        servico.nome(),
                                        novasNotas.get(servico.especialidadeId())))
                        .toList();

        return repository.salvar(
                new Avaliacao(
                        atual.id(),
                        atual.agendamentoId(),
                        atual.prestadorId(),
                        atual.clienteId(),
                        command.notaGeral(),
                        normalizar(command.comentario()),
                        atual.dataAtendimento(),
                        atual.tipoVeiculoId(),
                        notas,
                        atual.criadoEm(),
                        clock.instant().truncatedTo(ChronoUnit.MICROS)));
    }

    public void excluir(String firebaseId, UUID id) {
        var autor = autor(firebaseId, TipoUsuario.CLIENTE, true);
        repository.excluir(propria(id, autor.id()).id());
    }

    public Avaliacao consultarAgendamento(String firebaseId, UUID agendamentoId) {
        var autor = autor(firebaseId, TipoUsuario.CLIENTE, false);
        return repository
                .buscarPorAgendamento(agendamentoId)
                .filter(item -> item.clienteId().equals(autor.id()))
                .orElseThrow(GerenciarAvaliacoes::naoEncontrado);
    }

    public AvaliacaoRepository.Autor autor(String firebaseId, TipoUsuario tipo, boolean bloquear) {
        var autor =
                repository
                        .buscarAutor(firebaseId, bloquear)
                        .orElseThrow(GerenciarAvaliacoes::naoEncontrado);
        if (!autor.ativo() || autor.tipo() != tipo) {
            throw new AvaliacaoException(
                    AvaliacaoException.Motivo.SEM_PERMISSAO,
                    "Seu perfil não permite esta operação.");
        }
        return autor;
    }

    public void validarPrestador(UUID prestadorId) {
        if (!repository.prestadorAtivo(prestadorId)) {
            throw naoEncontrado();
        }
    }

    private Avaliacao propria(UUID id, UUID clienteId) {
        return repository
                .buscar(id)
                .filter(item -> item.clienteId().equals(clienteId))
                .orElseThrow(GerenciarAvaliacoes::naoEncontrado);
    }

    private void validar(AvaliarCommand command, Set<Long> esperados) {
        validarNota(command.notaGeral());
        var recebidos = new HashSet<Long>();
        if (command.servicos() == null) {
            throw new IllegalArgumentException("Informe as notas dos serviços realizados.");
        }
        for (var servico : command.servicos()) {
            if (servico == null
                    || servico.especialidadeId() == null
                    || !recebidos.add(servico.especialidadeId())) {
                throw new IllegalArgumentException("Informe cada serviço uma única vez.");
            }
            validarNota(servico.nota());
        }
        if (!recebidos.equals(esperados)) {
            throw new IllegalArgumentException(
                    "Avalie todos e somente os serviços deste atendimento.");
        }
    }

    private void validarNota(int nota) {
        if (nota < 1 || nota > 5) {
            throw new IllegalArgumentException("As notas devem ser inteiras entre 1 e 5.");
        }
    }

    private String normalizar(String comentario) {
        if (comentario == null) {
            return null;
        }
        var texto =
                Normalizer.normalize(comentario, Normalizer.Form.NFC)
                        .replace("\r\n", "\n")
                        .replace('\r', '\n');
        if (texto.codePoints().anyMatch(c -> Character.isISOControl(c) && c != '\n' && c != '\t')) {
            throw new IllegalArgumentException(
                    "O comentário contém caracteres de controle inválidos.");
        }
        texto =
                texto.lines()
                        .map(linha -> linha.replaceAll("[\\p{Zs}\\t]+", " ").strip())
                        .collect(Collectors.joining("\n"))
                        .strip();
        if (texto.length() > 1000) {
            throw new IllegalArgumentException("O comentário deve ter até 1000 caracteres.");
        }
        return texto.isBlank() ? null : texto;
    }

    private static AvaliacaoException naoEncontrado() {
        return new AvaliacaoException(
                AvaliacaoException.Motivo.NAO_ENCONTRADO,
                "Avaliação, atendimento ou perfil não encontrado.");
    }
}
