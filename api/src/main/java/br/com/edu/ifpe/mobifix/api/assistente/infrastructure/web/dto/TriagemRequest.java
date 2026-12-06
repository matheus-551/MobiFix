package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TriagemRequest(
        @NotBlank @Size(max = 500) String mensagem,
        @Size(max = 100) String cidade,
        @Pattern(regexp = "[A-Za-z]{2}") String uf
) {}
