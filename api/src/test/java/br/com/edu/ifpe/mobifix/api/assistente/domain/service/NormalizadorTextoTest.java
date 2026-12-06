package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import org.junit.jupiter.api.Test;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class NormalizadorTextoTest {

    /**
     * O arquivo normalizacao.csv é gerado pela função normalizar() do ml/treinar.py
     * (colunas: entrada em Base64 UTF-8 e resultado esperado, separadas por TAB).
     * Se a normalização mudar em um lado, o arquivo deve ser regerado e este teste prova a equivalência.
     */
    @Test
    void produzMesmoResultadoDoTreinarPy() throws Exception {
        int verificados = 0;

        try (InputStream entrada = getClass().getResourceAsStream("/assistente/normalizacao.csv");
             BufferedReader leitor = new BufferedReader(new InputStreamReader(entrada, StandardCharsets.UTF_8))) {
            String linha = leitor.readLine();

            while (linha != null) {
                String[] partes = linha.split("\t", -1);
                String texto = new String(Base64.getDecoder().decode(partes[0]), StandardCharsets.UTF_8);

                assertEquals(partes[1], NormalizadorTexto.normalizar(texto), "Entrada: " + texto);

                verificados++;
                linha = leitor.readLine();
            }
        }

        assertTrue(verificados >= 20);
    }
}
