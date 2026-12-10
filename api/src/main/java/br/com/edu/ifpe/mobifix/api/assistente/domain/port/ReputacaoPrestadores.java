package br.com.edu.ifpe.mobifix.api.assistente.domain.port;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Reputação real dos prestadores, vinda das avaliações cadastradas. Nada aqui é inventado:
 * prestador sem avaliações simplesmente não aparece no mapa de resumos.
 */
public interface ReputacaoPrestadores {

    Map<UUID, Resumo> resumir(List<UUID> prestadorIds);

    /** Comentários mais recentes (não vazios) escritos por clientes, no máximo {@code limite}. */
    List<Comentario> comentarios(UUID prestadorId, int limite);

    record Resumo(BigDecimal media, long quantidade) {}

    record Comentario(String texto, int nota, LocalDate data) {}
}
