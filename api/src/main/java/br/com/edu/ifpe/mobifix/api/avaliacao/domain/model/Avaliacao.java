package br.com.edu.ifpe.mobifix.api.avaliacao.domain.model;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record Avaliacao(
        UUID id,
        UUID agendamentoId,
        UUID prestadorId,
        UUID clienteId,
        int notaGeral,
        String comentario,
        LocalDate dataAtendimento,
        Long tipoVeiculoId,
        List<NotaServico> servicos,
        Instant criadoEm,
        Instant atualizadoEm) {

    public Avaliacao {
        servicos = List.copyOf(servicos);
    }

    public record NotaServico(Long especialidadeId, String nome, int nota) {}
}
