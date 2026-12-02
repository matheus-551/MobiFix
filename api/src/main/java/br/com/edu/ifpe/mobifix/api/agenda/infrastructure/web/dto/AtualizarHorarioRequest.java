package br.com.edu.ifpe.mobifix.api.agenda.infrastructure.web.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.LocalDate;
import java.time.LocalTime;

public record AtualizarHorarioRequest(
        @NotNull @PositiveOrZero Integer capacidadeTotal,
        @NotNull Boolean bloqueado,
        LocalDate data,
        LocalTime horaInicio) {

    public AtualizarHorarioRequest(Integer capacidadeTotal, Boolean bloqueado) {
        this(capacidadeTotal, bloqueado, null, null);
    }
}
