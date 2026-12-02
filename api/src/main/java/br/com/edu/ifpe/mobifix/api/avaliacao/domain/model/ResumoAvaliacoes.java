package br.com.edu.ifpe.mobifix.api.avaliacao.domain.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public record ResumoAvaliacoes(
        BigDecimal mediaGeral,
        long quantidade,
        long somaNotas,
        Map<Integer, Long> distribuicao,
        long quantidadeSemTipoVeiculo,
        List<ResumoServico> servicos,
        Instant atualizadoEm) {

    public record ResumoServico(
            Long especialidadeId, String nome, BigDecimal media, long quantidade, long somaNotas) {}
}
