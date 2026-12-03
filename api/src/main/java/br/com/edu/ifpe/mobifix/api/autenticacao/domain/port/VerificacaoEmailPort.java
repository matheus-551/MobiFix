package br.com.edu.ifpe.mobifix.api.autenticacao.domain.port;

import br.com.edu.ifpe.mobifix.api.autenticacao.domain.model.CodigoEmail;

public interface VerificacaoEmailPort {

    CodigoEmail bloquear(String firebaseId);

    void salvar(CodigoEmail codigo);

    Conta consultarConta(String firebaseId);

    void marcarVerificado(String firebaseId, String emailEsperado);

    String gerarCodigo();

    String gerarNonce();

    String proteger(String firebaseId, String email, String nonce, String codigo);

    boolean corresponde(String hash, String recebido);

    void enviar(String email, String codigo);

    record Conta(String email, boolean verificado, boolean desabilitado) {}
}
