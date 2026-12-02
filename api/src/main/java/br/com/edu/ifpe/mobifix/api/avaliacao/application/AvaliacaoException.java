package br.com.edu.ifpe.mobifix.api.avaliacao.application;

public class AvaliacaoException extends RuntimeException {

    private final Motivo motivo;

    public AvaliacaoException(Motivo motivo, String mensagem) {
        super(mensagem);
        this.motivo = motivo;
    }

    public Motivo motivo() {
        return motivo;
    }

    public enum Motivo {
        NAO_ENCONTRADO,
        SEM_PERMISSAO,
        CONFLITO,
        REGRA
    }
}
