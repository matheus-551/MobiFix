package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Perguntas de confirmação por especialidade, lidas de um arquivo de configuração (sem LLM).
 * Formato de cada linha: Especialidade=pergunta 1|pergunta 2. Linhas iniciadas por # são comentários.
 */
public final class PerguntasTriagem {

    private static final int MAXIMO_PERGUNTAS = 2;

    private final Map<String, List<String>> porEspecialidade;

    private PerguntasTriagem(Map<String, List<String>> porEspecialidade) {
        this.porEspecialidade = porEspecialidade;
    }

    public static PerguntasTriagem vazias() {
        return new PerguntasTriagem(Map.of());
    }

    public static PerguntasTriagem carregar(InputStream entrada) throws IOException {
        Map<String, List<String>> perguntas = new HashMap<>();
        BufferedReader leitor = new BufferedReader(new InputStreamReader(entrada, StandardCharsets.UTF_8));
        String linha = leitor.readLine();

        while (linha != null) {
            int separador = linha.indexOf('=');

            if (!linha.startsWith("#") && separador > 0) {
                String nome = linha.substring(0, separador).strip();
                List<String> itens = List.of(linha.substring(separador + 1).split("\\|"))
                        .stream()
                        .map(String::strip)
                        .filter(item -> !item.isEmpty())
                        .limit(MAXIMO_PERGUNTAS)
                        .toList();

                perguntas.put(nome, itens);
            }

            linha = leitor.readLine();
        }

        return new PerguntasTriagem(Map.copyOf(perguntas));
    }

    public List<String> perguntasDe(String especialidade) {
        return porEspecialidade.getOrDefault(especialidade, List.of());
    }
}
