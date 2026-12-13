package br.com.edu.ifpe.mobifix.api.notificacao.application;

public class NotificacaoException extends RuntimeException {

    private final int status;

    public NotificacaoException(int status, String mensagem) {
        super(mensagem);
        this.status = status;
    }

    public int status() {
        return status;
    }
}
