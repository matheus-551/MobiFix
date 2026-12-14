package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web.dto;

import br.com.edu.ifpe.mobifix.api.prestador.infrastructure.web.dto.PrestadorPublicoResponse.ItemCatalogoResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record TriagemResponse(
        String acao,
        String mensagem,
        String alerta,
        ItemCatalogoResponse veiculo,
        List<CandidataResponse> candidatas,
        List<ItemCatalogoResponse> opcoesVeiculo,
        List<PrestadorRecomendadoResponse> prestadores
) {

    public record CandidataResponse(Long especialidadeId, String nome, double confianca, List<String> perguntas) {}

    /**
     * Prestador do cadastro com a reputação real. {@code mediaGeral} é nula e {@code quantidadeAvaliacoes}
     * é zero quando o prestador ainda não tem avaliações; os comentários são de clientes reais.
     */
    public record PrestadorRecomendadoResponse(
            UUID id,
            String nome,
            String descricao,
            String cidade,
            String uf,
            List<ItemCatalogoResponse> tiposVeiculo,
            List<ItemCatalogoResponse> especialidades,
            BigDecimal mediaGeral,
            long quantidadeAvaliacoes,
            List<ComentarioResponse> comentarios
    ) {}

    public record ComentarioResponse(String texto, int nota, LocalDate data) {}
}
