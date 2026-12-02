package br.com.edu.ifpe.mobifix.api.agenda.application;

import java.time.LocalDate;
import java.time.LocalTime;

public record AtualizarHorarioCommand(
        int capacidadeTotal, boolean bloqueado, LocalDate data, LocalTime horaInicio) {

    public AtualizarHorarioCommand(int capacidadeTotal, boolean bloqueado) {
        this(capacidadeTotal, bloqueado, null, null);
    }
}
