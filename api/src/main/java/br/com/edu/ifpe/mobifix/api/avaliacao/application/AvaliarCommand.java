package br.com.edu.ifpe.mobifix.api.avaliacao.application;

import java.util.List;

public record AvaliarCommand(int notaGeral, String comentario, List<NotaServico> servicos) {

    public record NotaServico(Long especialidadeId, int nota) {}
}
