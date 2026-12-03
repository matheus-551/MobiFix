package br.com.edu.ifpe.mobifix.api.autenticacao.infrastructure.transaction;

import br.com.edu.ifpe.mobifix.api.autenticacao.application.GerenciarVerificacaoEmail;
import br.com.edu.ifpe.mobifix.api.autenticacao.application.VerificacaoEmailException;
import br.com.edu.ifpe.mobifix.api.autenticacao.domain.port.VerificacaoEmailPort;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;

@Service
public class VerificacaoEmailTransacional {

    private final GerenciarVerificacaoEmail regras;

    public VerificacaoEmailTransacional(
            VerificacaoEmailPort port, @Qualifier("agendaClock") Clock clock) {
        this.regras = new GerenciarVerificacaoEmail(port, clock);
    }

    @Transactional(noRollbackFor = VerificacaoEmailException.class)
    public GerenciarVerificacaoEmail.Envio solicitar(String firebaseId) {
        return regras.solicitar(firebaseId);
    }

    @Transactional
    public GerenciarVerificacaoEmail.Envio situacao(String firebaseId) {
        return regras.situacao(firebaseId);
    }

    @Transactional(noRollbackFor = VerificacaoEmailException.class)
    public void confirmar(String firebaseId, String codigo) {
        regras.confirmar(firebaseId, codigo);
    }
}
