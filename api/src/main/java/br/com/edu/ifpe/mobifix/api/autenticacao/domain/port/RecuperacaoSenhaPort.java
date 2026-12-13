package br.com.edu.ifpe.mobifix.api.autenticacao.domain.port;

import java.time.Instant;

public interface RecuperacaoSenhaPort {

    boolean permitir(String email, String origem, Instant agora);

    void enviarLink(String email);
}
