package br.com.edu.ifpe.mobifix.api.assistente.application;

public class LimiteTriagemExcedidoException extends RuntimeException {

    private final long aguardarSegundos;

    public LimiteTriagemExcedidoException(long aguardarSegundos) {
        super("Muitas solicitações ao assistente. Aguarde alguns segundos e tente novamente.");
        this.aguardarSegundos = aguardarSegundos;
    }

    public long aguardarSegundos() {
        return aguardarSegundos;
    }
}
