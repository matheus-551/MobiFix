package br.com.edu.ifpe.mobifix.api.autenticacao.application;

import br.com.edu.ifpe.mobifix.api.autenticacao.domain.port.RecuperacaoSenhaPort;

import java.time.Clock;
import java.util.Locale;

public class RecuperarSenha {

    private final RecuperacaoSenhaPort port;

    private final Clock clock;

    public RecuperarSenha(RecuperacaoSenhaPort port, Clock clock) {
        this.port = port;
        this.clock = clock;
    }

    public void solicitar(String email, String origem) {
        String normalizado = email.strip().toLowerCase(Locale.ROOT);

        if (!port.permitir(normalizado, origem, clock.instant())) {
            throw new VerificacaoEmailException(
                    VerificacaoEmailException.Motivo.LIMITE,
                    "Aguarde antes de solicitar outro e-mail de recuperação.",
                    60);
        }

        port.enviarLink(normalizado);
    }
}
