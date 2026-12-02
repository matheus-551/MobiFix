package br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.web.dto;

import br.com.edu.ifpe.mobifix.api.avaliacao.application.AvaliarCommand;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record AvaliacaoRequest(
        UUID agendamentoId,
        @NotNull @DecimalMin("1") @DecimalMax("5") @Digits(integer = 1, fraction = 0)
                BigDecimal notaGeral,
        @Size(max = 2000) String comentario,
        @NotEmpty @Size(max = 100) List<@Valid @NotNull NotaServico> servicos) {

    public record NotaServico(
            @NotNull Long especialidadeId,
            @NotNull @DecimalMin("1") @DecimalMax("5") @Digits(integer = 1, fraction = 0)
                    BigDecimal nota) {}

    public AvaliarCommand toCommand() {
        return new AvaliarCommand(
                notaGeral.intValueExact(),
                comentario,
                servicos.stream()
                        .map(item ->
                                new AvaliarCommand.NotaServico(
                                        item.especialidadeId(), item.nota().intValueExact()))
                        .toList());
    }
}
