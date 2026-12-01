package br.com.edu.ifpe.mobifix.api.agendamento.infrastructure.web.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record CriarAgendamentoRequest(
        @NotNull UUID veiculoId,
        @NotNull UUID horarioId,
        @Positive Long especialidadeId,
        @Size(min = 1, max = 20) List<@NotNull @Positive Long> especialidadeIds,
        @Size(max = 2000) String descricaoProblema) {

    public CriarAgendamentoRequest(UUID veiculoId, UUID horarioId, Long especialidadeId) {
        this(veiculoId, horarioId, especialidadeId, null, null);
    }
}
