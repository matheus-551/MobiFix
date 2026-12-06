package br.com.edu.ifpe.mobifix.api.assistente.infrastructure.ml;

import br.com.edu.ifpe.mobifix.api.assistente.domain.port.ClassificadorEspecialidade.Previsao;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.io.InputStream;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ClassificadorTfIdfTest {

    private static ClassificadorTfIdf classificador;

    @BeforeAll
    static void carregarModelo() throws Exception {
        try (InputStream entrada = ClassificadorTfIdfTest.class
                .getResourceAsStream("/assistente/modelo.txt")) {
            classificador = ClassificadorTfIdf.carregar(entrada);
        }
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "meu carro faz um barulho estranho quando passo em buracos|Suspensão",
            "o ar não está gelando|Ar-condicionado",
            "pedal de freio mole|Freios",
            "quero trocar o oleo|Troca de óleo"
    })
    void classificaFrasesTipicas(String frase, String esperada) {
        List<Previsao> previsoes = classificador.classificar(frase);

        assertEquals(esperada, previsoes.get(0).especialidade());
    }

    @Test
    void probabilidadesSomamUm() {
        double soma = classificador.classificar("o motor está esquentando")
                .stream()
                .mapToDouble(Previsao::probabilidade)
                .sum();

        assertEquals(1.0, soma, 1e-9);
    }

    @Test
    void textoSemTermosConhecidosNaoGeraPrevisao() {
        assertTrue(classificador.classificar("   ").isEmpty());
    }
}
