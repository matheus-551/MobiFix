package br.com.edu.ifpe.mobifix.api.autenticacao.application;

public class VerificacaoEmailException extends RuntimeException {

    private final Motivo motivo;

    private final long aguardarSegundos;

    public VerificacaoEmailException(Motivo motivo, String mensagem) {
        this(motivo, mensagem, 0);
    }

    public VerificacaoEmailException(Motivo motivo, String mensagem, long aguardarSegundos) {
        super(mensagem);
        this.motivo = motivo;
        this.aguardarSegundos = aguardarSegundos;
    }

    public Motivo motivo() {
        return motivo;
    }

    public long aguardarSegundos() {
        return aguardarSegundos;
    }

    public enum Motivo {
        CODIGO_INVALIDO,
        LIMITE,
        CONTA_INVALIDA
    }
}
