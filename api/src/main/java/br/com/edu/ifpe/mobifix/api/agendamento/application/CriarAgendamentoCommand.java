package br.com.edu.ifpe.mobifix.api.agendamento.application;

import java.util.HashSet;
import java.util.List;
import java.util.UUID;

public record CriarAgendamentoCommand(
        UUID veiculoId,
        UUID horarioId,
        Long especialidadeId,
        List<Long> especialidadeIds,
        String descricaoProblema) {

    public CriarAgendamentoCommand {
        if (veiculoId == null || horarioId == null) {
            throw new IllegalArgumentException("Informe veículo e horário válidos.");
        }
        if (especialidadeIds == null) {
            especialidadeIds = especialidadeId == null ? List.of() : List.of(especialidadeId);
        }
        if (especialidadeIds.isEmpty()
                || especialidadeIds.size() > 20
                || especialidadeIds.stream().anyMatch(id -> id == null || id <= 0)
                || new HashSet<>(especialidadeIds).size() != especialidadeIds.size()) {
            throw new IllegalArgumentException(
                    "Informe de 1 a 20 especialidades válidas, sem repetição.");
        }
        if (especialidadeId != null && !especialidadeId.equals(especialidadeIds.getFirst())) {
            throw new IllegalArgumentException(
                    "A especialidade principal deve ser a primeira da lista.");
        }
        especialidadeIds = List.copyOf(especialidadeIds);
        especialidadeId = especialidadeIds.getFirst();
        descricaoProblema = descricaoProblema == null ? "" : descricaoProblema.strip();
        if (descricaoProblema.length() > 2000) {
            throw new IllegalArgumentException("A descrição deve ter no máximo 2000 caracteres.");
        }
    }

    public CriarAgendamentoCommand(UUID veiculoId, UUID horarioId, Long especialidadeId) {
        this(veiculoId, horarioId, especialidadeId, null, null);
    }
}
