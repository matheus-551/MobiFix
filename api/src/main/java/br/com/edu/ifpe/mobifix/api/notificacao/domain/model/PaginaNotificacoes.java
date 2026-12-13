package br.com.edu.ifpe.mobifix.api.notificacao.domain.model;

import java.util.List;

public record PaginaNotificacoes(
        List<Notificacao> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        long naoLidas) {}
