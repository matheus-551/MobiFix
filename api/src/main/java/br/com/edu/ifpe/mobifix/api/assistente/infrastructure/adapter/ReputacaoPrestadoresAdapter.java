package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.adapter;

import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ReputacaoPrestadores;
import br.com.edu.ifpe.mobifix.api.avaliacao.domain.model.Avaliacao;
import br.com.edu.ifpe.mobifix.api.avaliacao.infrastructure.transaction.AvaliacoesTransacionais;

import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Lê a reputação dos prestadores do sistema de avaliações já existente (avaliações verificadas de
 * atendimentos concluídos). Não cria nem altera nenhuma avaliação.
 */
@Component
public class ReputacaoPrestadoresAdapter implements ReputacaoPrestadores {

    /** Limite do endpoint de resumos por chamada. */
    private static final int LOTE_RESUMOS = 100;

    private static final int AVALIACOES_LIDAS_POR_PRESTADOR = 20;

    private final AvaliacoesTransacionais avaliacoes;

    public ReputacaoPrestadoresAdapter(AvaliacoesTransacionais avaliacoes) {
        this.avaliacoes = avaliacoes;
    }

    @Override
    public Map<UUID, Resumo> resumir(List<UUID> prestadorIds) {
        Map<UUID, Resumo> resumos = new HashMap<>();
        List<UUID> unicos = prestadorIds.stream().distinct().toList();

        for (int inicio = 0; inicio < unicos.size(); inicio += LOTE_RESUMOS) {
            List<UUID> lote = unicos.subList(inicio, Math.min(inicio + LOTE_RESUMOS, unicos.size()));

            avaliacoes.resumirPrestadores(lote)
                    .forEach((id, resumo) -> resumos.put(id, new Resumo(resumo.mediaGeral(), resumo.quantidade())));
        }

        return resumos;
    }

    @Override
    public List<Comentario> comentarios(UUID prestadorId, int limite) {
        return avaliacoes.listarPrestador(prestadorId, 0, AVALIACOES_LIDAS_POR_PRESTADOR).content().stream()
                .filter(avaliacao -> avaliacao.comentario() != null && !avaliacao.comentario().isBlank())
                .limit(limite)
                .map(ReputacaoPrestadoresAdapter::comentario)
                .toList();
    }

    private static Comentario comentario(Avaliacao avaliacao) {
        return new Comentario(avaliacao.comentario(), avaliacao.notaGeral(), avaliacao.dataAtendimento());
    }
}
