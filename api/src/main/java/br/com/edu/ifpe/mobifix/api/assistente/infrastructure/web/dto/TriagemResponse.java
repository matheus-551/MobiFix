package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web.dto;

import br.com.edu.ifpe.mobifix.api.prestador.infrastructure.web.dto.PrestadorPublicoResponse;

import java.util.List;

public record TriagemResponse(
        String acao,
        String alerta,
        List<CandidataResponse> candidatas,
        List<PrestadorPublicoResponse> prestadores
) {

    public record CandidataResponse(Long especialidadeId, String nome, double confianca, List<String> perguntas) {}
}
