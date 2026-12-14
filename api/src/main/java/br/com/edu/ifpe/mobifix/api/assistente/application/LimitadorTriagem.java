package br.com.edu.ifpe.mobifix.api.assistente.application;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

/**
 * Limite simples e em memória de triagens por usuário (janela fixa), para evitar abuso do endpoint.
 */
public class LimitadorTriagem {

    private static final int LIMITE_PARA_LIMPEZA = 10_000;

    private final int maximo;

    private final Duration janela;

    private final Clock relogio;

    private final Map<String, Contagem> contagens = new HashMap<>();

    public LimitadorTriagem(int maximo, Duration janela, Clock relogio) {
        if (maximo < 1 || janela.isNegative() || janela.isZero()) {
            throw new IllegalArgumentException("Limite de triagens inválido.");
        }

        this.maximo = maximo;
        this.janela = janela;
        this.relogio = relogio;
    }

    public synchronized void registrar(String chave) {
        Instant agora = relogio.instant();

        if (contagens.size() > LIMITE_PARA_LIMPEZA) {
            contagens.values().removeIf(contagem -> !contagem.fim().isAfter(agora));
        }

        Contagem atual = contagens.get(chave);

        if (atual == null || !atual.fim().isAfter(agora)) {
            contagens.put(chave, new Contagem(1, agora.plus(janela)));
            return;
        }

        if (atual.quantidade() >= maximo) {
            long segundos = Math.max(1, Duration.between(agora, atual.fim()).toSeconds());

            throw new LimiteTriagemExcedidoException(segundos);
        }

        contagens.put(chave, new Contagem(atual.quantidade() + 1, atual.fim()));
    }

    private record Contagem(int quantidade, Instant fim) {}
}
