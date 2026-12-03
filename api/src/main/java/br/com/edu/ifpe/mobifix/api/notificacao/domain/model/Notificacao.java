package br.com.edu.ifpe.mobifix.api.notificacao.domain.model;

import br.com.edu.ifpe.mobifix.api.usuario.domain.model.TipoUsuario;

import java.time.Instant;
import java.util.UUID;

public record Notificacao(
        UUID id,
        UUID usuarioId,
        TipoUsuario destinatario,
        TipoNotificacao tipo,
        UUID referenciaId,
        String titulo,
        String mensagem,
        Instant criadaEm,
        Instant lidaEm) {}
