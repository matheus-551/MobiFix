package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * {@code especialidadeId} e {@code tipoVeiculoId} são opcionais: o chat os envia quando o cliente já
 * escolheu uma opção nos botões (por exemplo, o tipo do veículo ou a especialidade).
 */
public record TriagemRequest(
        @NotBlank @Size(max = 500) String mensagem,
        @Size(max = 100) String cidade,
        @Pattern(regexp = "[A-Za-z]{2}") String uf,
        @Positive Long especialidadeId,
        @Positive Long tipoVeiculoId
) {}
