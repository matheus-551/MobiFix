package br.com.edu.ifpe.mobifix.api.assistente.domain.service;

import br.com.edu.ifpe.mobifix.api.assistente.domain.service.CompreensaoProblema.Compreensao;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CompreensaoProblemaTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Minha moto furou o pneu.|Moto",
            "minha motocicleta não pega|Moto",
            "o carro está com barulho|Carro",
            "preciso consertar meu caminhão|Caminhão",
            "a kombi está esquentando|Van",
            "o ônibus da empresa parou|Ônibus",
            "minha mtoo furou|Moto",
            "meu carrro faz barulho|Carro",
            "o motor está falhando|"
    })
    void identificaOTipoDeVeiculo(String frase, String esperado) {
        String veiculo = CompreensaoProblema.interpretar(frase).tipoVeiculo();

        if (esperado == null) {
            assertNull(veiculo);
        } else {
            assertEquals(esperado, veiculo);
        }
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Minha moto furou o pneu.|Pneus",
            "minha mtoo furou o pnue|Pneus",
            "preciso de uma borracharia|Pneus",
            "pedal do freio mole|Freios",
            "tá com o freeio mole|Freios",
            "barulho quando passo em buracos|Suspensão",
            "bateria arriou e nao liga|Elétrica",
            "vazando oleo do motor|Motor",
            "quero trocar o oleo|Troca de óleo",
            "a embreagem esta patinando|Transmissão",
            "a correntinha da moto esta frouxa|Transmissão",
            "o ar não está gelando|Ar-condicionado"
    })
    void aplicaRegrasDeEspecialidade(String frase, String esperada) {
        Compreensao compreensao = CompreensaoProblema.interpretar(frase);

        assertEquals(List.of(esperada), compreensao.especialidades());
        assertTrue(compreensao.temEspecialidadeDeterminada());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Meu carro não está ligando.",
            "minha moto nao pega de manhã",
            "o carro não dá partida"
    })
    void falhaAoLigarAceitaEletricaOuMotor(String frase) {
        Compreensao compreensao = CompreensaoProblema.interpretar(frase);

        assertEquals(List.of("Elétrica", "Motor"), compreensao.especialidades());
        assertTrue(compreensao.aceitaTodas());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "meu carro furou o pneu e o freio esta mole",
            "pneu careca e o amortecedor estalando"
    })
    void doisProblemasViramHipotesesConcorrentes(String frase) {
        Compreensao compreensao = CompreensaoProblema.interpretar(frase);

        assertTrue(compreensao.especialidades().size() > 1);
        assertFalse(compreensao.temEspecialidadeDeterminada());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "carro faz barulho estranho",
            "xyz abc",
            "'   '"
    })
    void fraseVagaNaoGeraEspecialidade(String frase) {
        assertTrue(CompreensaoProblema.interpretar(frase).especialidades().isEmpty());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "motor|motor",
            "moto|moto",
            "carga|carga",
            "mecanico|mecanico"
    })
    void naoAlteraPalavrasCorretas(String palavra, String esperada) {
        assertEquals(esperada, CompreensaoProblema.corrigirDigitacao(palavra));
    }
}
