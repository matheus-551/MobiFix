package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.web.dto;

import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record AvaliacaoResponse(
        UUID id,
        UUID agendamentoId,
        UUID prestadorId,
        int notaGeral,
        String comentario,
        LocalDate dataAtendimento,
        Long tipoVeiculoId,
        List<Avaliacao.NotaServico> servicos,
        Instant criadoEm,
        Instant atualizadoEm) {

    public static AvaliacaoResponse privada(Avaliacao item) {
        return de(item, item.agendamentoId());
    }

    public static AvaliacaoResponse publica(Avaliacao item) {
        return de(item, null);
    }

    private static AvaliacaoResponse de(Avaliacao item, UUID agendamentoId) {
        return new AvaliacaoResponse(
                item.id(),
                agendamentoId,
                item.prestadorId(),
                item.notaGeral(),
                item.comentario(),
                item.dataAtendimento(),
                item.tipoVeiculoId(),
                item.servicos(),
                item.criadoEm(),
                item.atualizadoEm());
    }
}
